import requests
import json
import logging
import time

logger = logging.getLogger(__name__)

OLLAMA_URL = "http://127.0.0.1:11434/api/generate"
MODEL_NAME = "qwen2.5:3b"

class AIReasoningModule:
    def __init__(self, ollama_url: str = OLLAMA_URL, model_name: str = MODEL_NAME):
        self.ollama_url = ollama_url
        self.model_name = model_name

    def generate_explanation(self, ocr_data: dict, yolo_data: list, scan_type: str = "medicine") -> str:
        """
        Generates an easy-to-understand medical description based on OCR and YOLO inputs.
        Tries Ollama + Qwen locally. Returns JSON error if unavailable.
        """
        prompt = self._build_prompt(ocr_data, yolo_data, scan_type)
        
        # Prepare Ollama payload
        payload = {
            "model": self.model_name,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": 0.2,
                "top_p": 0.9,
                "max_tokens": 512
            }
        }

        try:
            prompt_length = len(prompt)
            logger.info("Attempting local Ollama Qwen inference...")
            logger.info(f"Ollama Request URL: {self.ollama_url}")
            logger.info(f"Ollama Model: {self.model_name}")
            logger.info(f"Prompt Length: {prompt_length} characters")
            logger.info(f"Ollama Payload: {json.dumps(payload)}")
            
            start_time = time.time()
            response = requests.post(self.ollama_url, json=payload, timeout=20.0)
            end_time = time.time()
            
            duration = end_time - start_time
            logger.info(f"Ollama Response Time: {duration:.2f} seconds")
            logger.info(f"Ollama Response Status: {response.status_code}")
            logger.info(f"Ollama Response Body: {response.text}")
            
            if response.status_code == 200:
                result_json = response.json()
                explanation = result_json.get("response", "").strip()
                if explanation:
                    # Append safety disclaimer
                    explanation += "\n\nDisclaimer: This information was generated offline by AI. Please consult a doctor or pharmacist to confirm before consumption."
                    return explanation
            
            error_msg = f"Ollama returned status code {response.status_code}. Response: {response.text}"
            logger.error(error_msg)
            return json.dumps({
                "success": False,
                "error": "AI service unavailable",
                "message": "Unable to connect to the AI assistant."
            })
        except Exception as e:
            error_msg = f"Ollama connection failed or timed out: {e}"
            logger.error(f"Ollama Exception: {error_msg}")
            return json.dumps({
                "success": False,
                "error": "AI service unavailable",
                "message": "Unable to connect to the AI assistant."
            })

    def _build_prompt(self, ocr_data: dict, yolo_data: list, scan_type: str) -> str:
        if scan_type == "report":
            prompt = f"""
[SYSTEM INSTRUCTION]
You are NexCura, an offline voice-guided healthcare assistant for the blind.
Your task is to explain laboratory and medical reports using clear, simple, spoken-friendly language.
Strictly adhere to the following rules:
1. Explain the **Overall summary** of the report.
2. List **Important findings**.
3. Point out any **Abnormal values**.
4. Mention the **Normal values** for comparison.
5. Explain the **Possible meaning** of these results.
6. Provide **Recommended next steps**.
7. State clearly whether a **medical consultation is advised**.
8. Do NOT make up facts. If information is missing, state that it is unclear.
9. Keep the total explanation brief so it is easy to listen to.

[INPUT DATA]
- Raw Scanned Lines:
{ocr_data.get('raw_text', '')}

Generate your response:
"""
            return prompt
        else:
            detections_summary = ", ".join([d["label"] for d in yolo_data]) or "no packaging items"
            
            prompt = f"""
[SYSTEM INSTRUCTION]
You are NexCura, an offline voice-guided healthcare assistant for the blind.
Your task is to explain medicine information using clear, simple, spoken-friendly language.
Strictly adhere to the following rules:
1. Generate the explanation with exactly these sections in order:
   - Medicine Name
   - Uses
   - How to use
   - Warnings
   - Storage
   - Common Side Effects
   - Serious Side Effects
   - When to consult a doctor
2. Use very simple language that is easy to listen to.
3. NEVER reply with "There is no text."
4. NEVER use fallback responses. You must generate the explanation using the provided data and your internal medical knowledge about the composition.
5. Do NOT include any other sections or introductory/concluding remarks.
6. If information is missing from the data, use your medical knowledge to fill in the standard uses, side effects, warnings, and storage based on the medicine name and composition.

[INPUT DATA]
- Structured Info: {json.dumps(ocr_data.get('structured_info', dict()))}
- Packaging Identified: {detections_summary}

Generate your response:
"""
            return prompt

# Singleton instance
ai_reasoning_module = AIReasoningModule()
