import os
import logging
import uuid
import re
import pyttsx3
import requests

logger = logging.getLogger(__name__)

def chunk_text(text: str, max_chars: int = 140) -> list:
    """Splits text into chunks under max_chars to avoid Google Translate 400 errors."""
    # Split text at sentence punctuation preserving it
    sentences = re.split(r'(?<=[.!?।])\s+', text)
    chunks = []
    current_chunk = ""

    for sentence in sentences:
        if len(sentence) > max_chars:
            # If a single sentence is too long, split it by commas or spaces
            subparts = re.split(r'(?<=[,])\s+', sentence)
            for subpart in subparts:
                if len(current_chunk) + len(subpart) < max_chars:
                    current_chunk += " " + subpart
                else:
                    if current_chunk:
                        chunks.append(current_chunk.strip())
                    current_chunk = subpart
        else:
            if len(current_chunk) + len(sentence) < max_chars:
                current_chunk += " " + sentence
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                current_chunk = sentence

    if current_chunk:
        chunks.append(current_chunk.strip())
    
    return [c for c in chunks if c]

class TTSModule:
    def __init__(self):
        self.enabled = False
        try:
            self.engine = pyttsx3.init()
            self.enabled = True
            logger.info("pyttsx3 Speech Engine initialized successfully.")
        except Exception as e:
            logger.error(f"Failed to initialize pyttsx3 Speech Engine: {e}")

    def synthesize(self, text: str, target_lang: str, output_dir: str) -> str:
        """
        Synthesizes text into an audio file using backend proxy fetching (primary)
        or local pyttsx3 offline voice engines (fallback). Supports multi-chunk text.
        """
        target_lang = target_lang.split("-")[0].lower()
        filename = f"tts_{uuid.uuid4()}.mp3"
        output_path = os.path.join(output_dir, filename)

        # 1. Google Translate TTS Proxy with dynamic text chunking
        try:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
            chunks = chunk_text(text, max_chars=140)
            logger.info(f"Chunked text into {len(chunks)} parts for {target_lang} TTS")
            
            combined_content = b""
            success_count = 0

            for i, chunk in enumerate(chunks):
                encoded_chunk = requests.utils.quote(chunk)
                url = f"https://translate.google.com/translate_tts?ie=UTF-8&tl={target_lang}&client=tw-ob&q={encoded_chunk}"
                
                response = requests.get(url, headers=headers, timeout=5)
                if response.status_code == 200:
                    combined_content += response.content
                    success_count += 1
                else:
                    logger.warning(f"Google TTS proxy chunk {i} returned status: {response.status_code}")

            if success_count > 0 and combined_content:
                with open(output_path, "wb") as f:
                    f.write(combined_content)
                logger.info(f"Successfully cached offline proxy TTS: {filename} ({success_count}/{len(chunks)} chunks)")
                return f"/uploads/{filename}"
            
            logger.warning("No TTS chunks were successfully retrieved. Falling back to pyttsx3.")
        except Exception as e:
            logger.error(f"Failed to fetch via Google TTS proxy: {e}. Falling back to pyttsx3.")

        # 2. Local offline pyttsx3 synthesis fallback (wav file format)
        if not self.enabled:
            logger.warning("TTS Engine is disabled. Cannot run local fallback.")
            return None

        filename_fallback = f"tts_{uuid.uuid4()}.wav"
        output_path_fallback = os.path.join(output_dir, filename_fallback)

        try:
            voices = self.engine.getProperty('voices')
            matching_voice = None

            for voice in voices:
                voice_name = voice.name.lower()
                voice_id = voice.id.lower()

                if target_lang == "te" and ("telugu" in voice_name or "te-in" in voice_id or "te_in" in voice_id):
                    matching_voice = voice.id
                    break
                elif target_lang == "hi" and ("hindi" in voice_name or "hi-in" in voice_id or "hi_in" in voice_id or "swara" in voice_name or "hema" in voice_name or "priya" in voice_name):
                    matching_voice = voice.id
                    break
                elif target_lang == "ta" and ("tamil" in voice_name or "ta-in" in voice_id or "ta_in" in voice_id or "valluvar" in voice_name or "kalpana" in voice_name):
                    matching_voice = voice.id
                    break
                elif target_lang == "en" and ("english" in voice_name or "en-us" in voice_id or "en_us" in voice_id or "david" in voice_name or "zira" in voice_name):
                    matching_voice = voice.id

            if matching_voice:
                logger.info(f"Selecting local voice ID: {matching_voice}")
                self.engine.setProperty('voice', matching_voice)
            
            self.engine.setProperty('rate', 155)
            self.engine.save_to_file(text, output_path_fallback)
            self.engine.runAndWait()

            logger.info(f"Local TTS fallback generated: {filename_fallback}")
            return f"/uploads/{filename_fallback}"

        except Exception as e:
            logger.error(f"Error in local pyttsx3 fallback: {e}")
            return None

# Singleton instance
tts_module = TTSModule()
