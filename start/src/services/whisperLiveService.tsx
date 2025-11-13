/**
 * WhisperLiveService
 * Connects to WhisperLiveKit backend for real-time transcription
 * Replicates the functionality of WhisperLive's frontend
 */

export class WhisperLiveService {
  private static instance: WhisperLiveService;
  
  // WebSocket
  private websocket: WebSocket | null = null;
  private websocketUrl: string = 'ws://localhost:9000/asr';
  
  // Audio Context and Nodes
  private audioContext: AudioContext | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private workletNode: AudioWorkletNode | null = null;
  
  // Recording state
  private isRecording: boolean = false;
  private mediaStream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private recorderWorker: Worker | null = null;
  
  // Configuration
  private serverUseAudioWorklet: boolean | null = null;
  private chunkDuration: number = 100; // milliseconds
  
  // State management
  private userClosing: boolean = false;
  private waitingForStop: boolean = false;
  
  // Callbacks
  private onTranscriptionCallback: ((data: any) => void) | null = null;
  private onStatusCallback: ((status: string) => void) | null = null;

  private constructor() {}

  public static getInstance(): WhisperLiveService {
    if (!WhisperLiveService.instance) {
      WhisperLiveService.instance = new WhisperLiveService();
    }
    return WhisperLiveService.instance;
  }

  /**
   * Set the WebSocket URL for the backend
   */
  public setWebSocketUrl(url: string): void {
    this.websocketUrl = url;
  }

  /**
   * Set callback for transcription results
   */
  public onTranscription(callback: (data: any) => void): void {
    this.onTranscriptionCallback = callback;
  }

  /**
   * Set callback for status updates
   */
  public onStatus(callback: (status: string) => void): void {
    this.onStatusCallback = callback;
  }

  /**
   * Setup WebSocket connection to WhisperLive backend
   */
  private setupWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log(`[WhisperLive] Connecting to ${this.websocketUrl}`);
        this.websocket = new WebSocket(this.websocketUrl);
      } catch (error) {
        this.updateStatus('Invalid WebSocket URL');
        reject(error);
        return;
      }

      this.websocket.onopen = () => {
        console.log('[WhisperLive] WebSocket connected');
        this.updateStatus('Connected to server');
        resolve();
      };

      this.websocket.onclose = () => {
        console.log('[WhisperLive] WebSocket closed');
        if (this.userClosing) {
          if (this.waitingForStop) {
            this.updateStatus('Processing finalized or connection closed');
          }
        } else {
          this.updateStatus('Disconnected from the WebSocket server');
          if (this.isRecording) {
            this.stopRecording();
          }
        }
        this.isRecording = false;
        this.waitingForStop = false;
        this.userClosing = false;
        this.websocket = null;
      };

      this.websocket.onerror = (error) => {
        console.error('[WhisperLive] WebSocket error:', error);
        this.updateStatus('Error connecting to WebSocket');
        reject(new Error('Error connecting to WebSocket'));
      };

      this.websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        this.handleWebSocketMessage(data);
      };
    });
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleWebSocketMessage(data: any): void {
    console.log('[WhisperLive] Received message:', data);

    // Handle config message
    if (data.type === 'config') {
      this.serverUseAudioWorklet = !!data.useAudioWorklet;
      const mode = this.serverUseAudioWorklet ? 'AudioWorklet (PCM)' : 'MediaRecorder (WebM)';
      console.log(`[WhisperLive] Server config: ${mode}`);
      this.updateStatus(`Connected. Using ${mode}`);
      return;
    }

    // Handle ready_to_stop message
    if (data.type === 'ready_to_stop') {
      console.log('[WhisperLive] Ready to stop received');
      this.waitingForStop = false;
      this.updateStatus('Finished processing audio! Ready to record again');
      
      if (this.websocket) {
        this.websocket.close();
      }
      return;
    }

    // Handle transcription data
    this.handleTranscriptionData(data);
  }

  /**
   * Handle transcription data from server
   */
  private handleTranscriptionData(data: any): void {
    const {
      lines = [],
      buffer_transcription = '',
      buffer_diarization = '',
      remaining_time_transcription = 0,
      remaining_time_diarization = 0,
      status = 'active_transcription',
    } = data;

    // Log to console as requested
    console.log('[WhisperLive] Transcription Update:', {
      status,
      lines,
      buffer_transcription,
      buffer_diarization,
      remaining_time_transcription,
      remaining_time_diarization,
    });

    // Special handling for no audio detected
    if (status === 'no_audio_detected') {
      console.log('[WhisperLive] No audio detected');
      this.updateStatus('No audio detected...');
      return;
    }

    // Log individual lines
    lines.forEach((line: any) => {
      if (line.speaker === -2) {
        console.log(`[WhisperLive] Silence detected: ${line.start} - ${line.end}`);
      } else if (line.speaker === 0) {
        console.log(`[WhisperLive] Processing (diarization lag: ${remaining_time_diarization}s)`);
      } else {
        console.log(`[WhisperLive] Speaker ${line.speaker}: "${line.text}" (${line.start} - ${line.end})`);
        if (line.detected_language) {
          console.log(`[WhisperLive] Detected language: ${line.detected_language}`);
        }
        if (line.translation) {
          console.log(`[WhisperLive] Translation: ${line.translation}`);
        }
      }
    });

    // Log buffer information
    if (buffer_transcription) {
      console.log(`[WhisperLive] Buffer transcription: "${buffer_transcription}"`);
    }
    if (buffer_diarization) {
      console.log(`[WhisperLive] Buffer diarization: "${buffer_diarization}"`);
    }

    // Call user callback if set
    if (this.onTranscriptionCallback) {
      this.onTranscriptionCallback(data);
    }
  }

  /**
   * Start recording and transcription
   */
  public async startRecording(): Promise<boolean> {
    if (this.isRecording) {
      console.warn('[WhisperLive] Already recording');
      return false;
    }

    try {
      // Setup WebSocket first
      await this.setupWebSocket();
      
      // Wait for config message
      await this.waitForConfig();

      // Start audio capture
      await this.startAudioCapture();
      
      this.isRecording = true;
      this.updateStatus('Recording and transcribing...');
      console.log('[WhisperLive] Recording started');
      return true;
    } catch (error) {
      console.error('[WhisperLive] Error starting recording:', error);
      this.updateStatus('Error starting recording');
      return false;
    }
  }

  /**
   * Wait for server config message
   */
  private waitForConfig(): Promise<void> {
    return new Promise((resolve) => {
      if (this.serverUseAudioWorklet !== null) {
        resolve();
        return;
      }

      const checkConfig = setInterval(() => {
        if (this.serverUseAudioWorklet !== null) {
          clearInterval(checkConfig);
          resolve();
        }
      }, 100);
    });
  }

  /**
   * Start audio capture from microphone
   */
  private async startAudioCapture(): Promise<void> {
    try {
      // Get microphone stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;

      // Create audio context
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.microphone = this.audioContext.createMediaStreamSource(stream);
      this.microphone.connect(this.analyser);

      // Use AudioWorklet or MediaRecorder based on server config
      if (this.serverUseAudioWorklet) {
        await this.setupAudioWorklet();
      } else {
        this.setupMediaRecorder(stream);
      }

      console.log('[WhisperLive] Audio capture started');
    } catch (error) {
      console.error('[WhisperLive] Error capturing audio:', error);
      throw error;
    }
  }

  /**
   * Setup AudioWorklet for PCM audio processing
   */
  private async setupAudioWorklet(): Promise<void> {
    if (!this.audioContext || !this.microphone) {
      throw new Error('AudioContext or microphone not initialized');
    }

    try {
      // Load AudioWorklet module
      await this.audioContext.audioWorklet.addModule('/pcm-worklet.js');
      
      // Create worklet node
      this.workletNode = new AudioWorkletNode(
        this.audioContext,
        'pcm-forwarder',
        {
          numberOfInputs: 1,
          numberOfOutputs: 0,
          channelCount: 1,
        }
      );

      // Connect microphone to worklet
      this.microphone.connect(this.workletNode);

      // Create recorder worker
      this.recorderWorker = new Worker('/recorder-worker.js');
      this.recorderWorker.postMessage({
        command: 'init',
        config: {
          sampleRate: this.audioContext.sampleRate,
        },
      });

      // Handle worker messages (PCM data ready)
      this.recorderWorker.onmessage = (e) => {
        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
          this.websocket.send(e.data.buffer);
        }
      };

      // Handle worklet messages (raw audio data)
      this.workletNode.port.onmessage = (e) => {
        const data = e.data;
        const ab = data instanceof ArrayBuffer ? data : data.buffer;
        this.recorderWorker?.postMessage(
          {
            command: 'record',
            buffer: ab,
          },
          [ab]
        );
      };

      console.log('[WhisperLive] AudioWorklet setup complete');
    } catch (error) {
      console.error('[WhisperLive] Error setting up AudioWorklet:', error);
      throw error;
    }
  }

  /**
   * Setup MediaRecorder for WebM audio
   */
  private setupMediaRecorder(stream: MediaStream): void {
    try {
      this.recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
    } catch (e) {
      this.recorder = new MediaRecorder(stream);
    }

    this.recorder.ondataavailable = (e) => {
      if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
        if (e.data && e.data.size > 0) {
          this.websocket.send(e.data);
        }
      }
    };

    this.recorder.start(this.chunkDuration);
    console.log('[WhisperLive] MediaRecorder setup complete');
  }

  /**
   * Stop recording and cleanup
   */
  public async stopRecording(): Promise<void> {
    console.log('[WhisperLive] Stopping recording...');
    this.userClosing = true;
    this.waitingForStop = true;

    // Stop media recorder
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.stop();
      this.recorder = null;
    }

    // Stop worklet node
    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode = null;
    }

    // Stop recorder worker
    if (this.recorderWorker) {
      this.recorderWorker.terminate();
      this.recorderWorker = null;
    }

    // Stop microphone
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }

    // Stop media stream
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    // Close audio context
    if (this.audioContext && this.audioContext.state !== 'closed') {
      await this.audioContext.close();
      this.audioContext = null;
    }

    this.isRecording = false;
    this.updateStatus('Recording stopped');
    console.log('[WhisperLive] Recording stopped and cleaned up');
  }

  /**
   * Get recording state
   */
  public getRecordingState(): boolean {
    return this.isRecording;
  }

  /**
   * Update status and call callback
   */
  private updateStatus(status: string): void {
    console.log(`[WhisperLive] Status: ${status}`);
    if (this.onStatusCallback) {
      this.onStatusCallback(status);
    }
  }

  /**
   * Cleanup all resources
   */
  public cleanup(): void {
    if (this.isRecording) {
      this.stopRecording();
    }
    
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }
  }
}
