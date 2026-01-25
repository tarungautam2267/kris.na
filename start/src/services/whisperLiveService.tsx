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
  private onLLMResponseCallback: ((userText: string, llmResponse: string) => void) | null = null;
  
  // Session management
  private userId: string | null = null;
  private sessionId: string | null = null;
  
  // Track last LLM response to prevent duplicates
  private lastLLMResponse: string = '';

  private constructor() {}

  public static getInstance(): WhisperLiveService {
    if (!WhisperLiveService.instance) {
      WhisperLiveService.instance = new WhisperLiveService();
    }
    return WhisperLiveService.instance;
  }

  /**
   * Set the user ID for session management
   */
  public setUserId(userId: string): void {
    this.userId = userId;
  }

  /**
   * Get the current session ID
   */
  public getSessionId(): string | null {
    return this.sessionId;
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
   * Set callback for LLM responses
   */
  public onLLMResponse(callback: (userText: string, llmResponse: string) => void): void {
    this.onLLMResponseCallback = callback;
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
        
        // Load conversation history from localStorage for anonymous users
        let conversationHistory: Array<{role: string, content: string}> = [];
        if (this.userId === 'newuser' && typeof window !== 'undefined') {
          try {
            const stored = localStorage.getItem('krisna_anonymous_history');
            if (stored) {
              conversationHistory = JSON.parse(stored);
              console.log('[WhisperLive] Loaded history from localStorage:', conversationHistory.length, 'messages');
            }
          } catch (e) {
            console.error('[WhisperLive] Failed to load history from localStorage:', e);
          }
        }
        
        // Send user_id and conversation history to server for session management
        if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
          const userId = this.userId || 'newuser';
          console.log(`[WhisperLive] Sending user_id: ${userId} with ${conversationHistory.length} history messages`);
          this.websocket.send(JSON.stringify({ 
            user_id: userId,
            conversation_history: conversationHistory.length > 0 ? conversationHistory : undefined
          }));
        }
        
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
    // Debug log to see what we're receiving
    if (data.llm_exchange) {
      console.log('[WhisperLive] 📥 Received LLM exchange from backend:', data.llm_exchange);
    }
    
    // Handle session info message
    if (data.type === 'session_info') {
      this.userId = data.user_id;
      this.sessionId = data.session_id;
      console.log(`[WhisperLive] Session info received: user_id=${this.userId}, session_id=${this.sessionId}`);
      return;
    }
    
    // Handle config message
    if (data.type === 'config') {
      this.serverUseAudioWorklet = !!data.useAudioWorklet;
      const mode = this.serverUseAudioWorklet ? 'AudioWorklet (PCM)' : 'MediaRecorder (WebM)';
      this.updateStatus(`Connected. Using ${mode}`);
      return;
    }

    // Handle ready_to_stop message
    if (data.type === 'ready_to_stop') {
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
      llm_exchange = null,
      status = 'active_transcription',
    } = data;

    // Handle LLM exchange FIRST - before any early returns
    if (llm_exchange && llm_exchange.user && llm_exchange.llm) {
      console.log('[WhisperLive] ✅ Processing LLM exchange:', llm_exchange);
      
      const userText = llm_exchange.user;
      const llmResponse = llm_exchange.llm;
      
      console.log('[WhisperLive] 🆕 LLM response received');
      
      // Log to console
      console.log('\n' + '='.repeat(60));
      console.log(`USER: ${userText}`);
      console.log(`LLM:  ${llmResponse}`);
      console.log('='.repeat(60) + '\n');
      
      // Save to localStorage for anonymous users
      if (this.userId === 'newuser' && typeof window !== 'undefined') {
        try {
          let conversationHistory: Array<{role: string, content: string}> = [];
          const stored = localStorage.getItem('krisna_anonymous_history');
          if (stored) {
            conversationHistory = JSON.parse(stored);
          }
          conversationHistory.push({ role: "user", content: userText });
          conversationHistory.push({ role: "assistant", content: llmResponse });
          localStorage.setItem('krisna_anonymous_history', JSON.stringify(conversationHistory));
          console.log('[WhisperLive] Saved conversation to localStorage');
        } catch (e) {
          console.error('[WhisperLive] Failed to save to localStorage:', e);
        }
      }
      
      // Call LLM response callback if set
      if (this.onLLMResponseCallback) {
        console.log('[WhisperLive] 📞 Calling LLM response callback');
        this.onLLMResponseCallback(userText, llmResponse);
      } else {
        console.log('[WhisperLive] ⚠️ No LLM response callback set');
      }
    } else if (llm_exchange) {
      console.log('[WhisperLive] ⚠️ Invalid LLM exchange structure:', llm_exchange);
    }

    // Special handling for no audio detected
    if (status === 'no_audio_detected') {
      this.updateStatus('No audio detected...');
      return;
    }
    
    // Call user callback if set (for backward compatibility)
    if (this.onTranscriptionCallback) {
      this.onTranscriptionCallback(data);
    }
  }

  /**
   * Start recording and transcription
   */
  public async startRecording(): Promise<boolean> {
    if (this.isRecording) {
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
      return true;
    } catch (error) {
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
    } catch (error) {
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
        };
      };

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
  }

  /**
   * Stop recording and cleanup
   */
  public async stopRecording(): Promise<void> {
    this.userClosing = true;
    this.waitingForStop = true;
    
    // Reset last LLM response
    this.lastLLMResponse = '';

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
