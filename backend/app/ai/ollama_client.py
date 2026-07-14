import requests
import json
import logging
import time

logger = logging.getLogger(__name__)

class OllamaClient:
    """Local Ollama integration for Qwen2.5 Instruct."""
    
    def __init__(self, base_url: str = "http://127.0.0.1:11434"):
        self.base_url = base_url
        self.generate_endpoint = f"{self.base_url}/api/generate"
        self.model = "qwen2.5:3b"  # Configurable based on available local model
        
    def is_available(self) -> bool:
        """Checks if the local Ollama daemon is running."""
        try:
            response = requests.get(f"{self.base_url}/api/tags", timeout=2)
            return response.status_code == 200
        except requests.exceptions.RequestException as e:
            logger.error(f"is_available check failed: {e}")
            return False

    def generate(self, prompt: str, system_prompt: str = "") -> str:
        """Generates a response from the local Qwen model."""
            
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system_prompt,
            "stream": False,
            "options": {
                "temperature": 0.1,  # Low temp for deterministic medical answers
                "top_p": 0.9
            }
        }
        
        try:
            prompt_length = len(prompt)
            logger.info(f"Ollama Request URL: {self.generate_endpoint}")
            logger.info(f"Ollama Model: {self.model}")
            logger.info(f"Prompt Length: {prompt_length} characters")
            logger.info(f"Ollama Payload: {json.dumps(payload)}")
            
            start_time = time.time()
            response = requests.post(self.generate_endpoint, json=payload, timeout=120)
            end_time = time.time()
            
            duration = end_time - start_time
            logger.info(f"Ollama Response Time: {duration:.2f} seconds")
            logger.info(f"Ollama Response Status: {response.status_code}")
            logger.info(f"Ollama Response Body: {response.text}")
            
            response.raise_for_status()
            data = response.json()
            return data.get("response", "").strip()
        except Exception as e:
            error_msg = f"Error during Ollama generation: {e}"
            logger.error(f"Ollama Exception: {error_msg}")
            return f"AI error: {error_msg}"
