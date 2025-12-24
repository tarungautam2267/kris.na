"""
LLM Client for conversational responses.

Supports:
- Ollama (local models like llama3.2)
- OpenAI (GPT-4, GPT-3.5)
- Anthropic (Claude)
"""

import aiohttp
import logging
from typing import Optional, List, Dict

logger = logging.getLogger(__name__)


class LLMClient:
    """
    Unified LLM client with support for multiple providers.
    """
    
    def __init__(
        self,
        provider: str = "ollama",
        model: str = "llama3.2",
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 500
    ):
        """
        Initialize LLM client.
        
        Args:
            provider: "ollama", "openai", or "anthropic"
            model: Model name (e.g., "llama3.2", "gpt-4", "claude-3-sonnet")
            api_key: API key for OpenAI/Anthropic (not needed for Ollama)
            base_url: Custom base URL (default: localhost:11434 for Ollama)
            system_prompt: System prompt to guide model behavior
            temperature: Sampling temperature (0.0-1.0)
            max_tokens: Maximum tokens in response
        """
        self.provider = provider.lower()
        self.model = model
        self.api_key = api_key
        self.temperature = temperature
        self.max_tokens = max_tokens
        
        # Conversation history
        self.conversation_history: List[Dict[str, str]] = []
        
        # System prompt
        if system_prompt is None:
            system_prompt = (
                "You are a helpful, friendly AI assistant. "
                "Provide concise, natural responses in a conversational tone. "
                "Keep answers brief unless more detail is requested."
            )
        self.system_prompt = system_prompt
        
        # Set base URL based on provider
        if base_url:
            self.base_url = base_url
        elif self.provider == "ollama":
            self.base_url = "http://localhost:11434"
        elif self.provider == "openai":
            self.base_url = "https://api.openai.com/v1"
        elif self.provider == "anthropic":
            self.base_url = "https://api.anthropic.com/v1"
        else:
            raise ValueError(f"Unsupported provider: {provider}")
        
        logger.info(
            f"LLM Client initialized: provider={self.provider}, "
            f"model={self.model}, base_url={self.base_url}"
        )
    
    async def chat(self, user_message: str, reset_history: bool = False) -> str:
        """
        Send a message and get a response.
        
        Args:
            user_message: User's input text
            reset_history: If True, clear conversation history before this message
        
        Returns:
            str: LLM's response text
        """
        if reset_history:
            self.conversation_history.clear()
        
        # Add user message to history
        self.conversation_history.append({
            "role": "user",
            "content": user_message
        })
        
        try:
            if self.provider == "ollama":
                response = await self._ollama_chat()
            elif self.provider == "openai":
                response = await self._openai_chat()
            elif self.provider == "anthropic":
                response = await self._anthropic_chat()
            else:
                raise ValueError(f"Unsupported provider: {self.provider}")
            
            # Add assistant response to history
            self.conversation_history.append({
                "role": "assistant",
                "content": response
            })
            
            return response
            
        except Exception as e:
            logger.error(f"LLM chat error: {e}", exc_info=True)
            raise
    
    async def _ollama_chat(self) -> str:
        """Chat with Ollama local model."""
        url = f"{self.base_url}/api/chat"
        
        # Build messages with system prompt
        messages = [{"role": "system", "content": self.system_prompt}]
        messages.extend(self.conversation_history)
        
        payload = {
            "model": self.model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": self.temperature,
                "num_predict": self.max_tokens
            }
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, timeout=aiohttp.ClientTimeout(total=60)) as resp:
                if resp.status != 200:
                    error_text = await resp.text()
                    raise Exception(f"Ollama API error ({resp.status}): {error_text}")
                
                data = await resp.json()
                return data["message"]["content"]
    
    async def _openai_chat(self) -> str:
        """Chat with OpenAI API."""
        if not self.api_key:
            raise ValueError("OpenAI API key required")
        
        url = f"{self.base_url}/chat/completions"
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        messages = [{"role": "system", "content": self.system_prompt}]
        messages.extend(self.conversation_history)
        
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": self.temperature,
            "max_tokens": self.max_tokens
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=60)) as resp:
                if resp.status != 200:
                    error_text = await resp.text()
                    raise Exception(f"OpenAI API error ({resp.status}): {error_text}")
                
                data = await resp.json()
                return data["choices"][0]["message"]["content"]
    
    async def _anthropic_chat(self) -> str:
        """Chat with Anthropic Claude API."""
        if not self.api_key:
            raise ValueError("Anthropic API key required")
        
        url = f"{self.base_url}/messages"
        
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": self.model,
            "system": self.system_prompt,
            "messages": self.conversation_history,
            "temperature": self.temperature,
            "max_tokens": self.max_tokens
        }
        
        async with aiohttp.ClientSession() as session:
            async with session.post(url, json=payload, headers=headers, timeout=aiohttp.ClientTimeout(total=60)) as resp:
                if resp.status != 200:
                    error_text = await resp.text()
                    raise Exception(f"Anthropic API error ({resp.status}): {error_text}")
                
                data = await resp.json()
                return data["content"][0]["text"]
    
    def clear_history(self):
        """Clear conversation history."""
        self.conversation_history.clear()
        logger.info("Conversation history cleared")
    
    def get_history(self) -> List[Dict[str, str]]:
        """Get current conversation history."""
        return self.conversation_history.copy()
    
    def set_system_prompt(self, prompt: str):
        """Update system prompt."""
        self.system_prompt = prompt
        logger.info(f"System prompt updated: {prompt[:100]}...")
