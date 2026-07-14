import os
import logging
from faster_whisper import WhisperModel

logger = logging.getLogger(__name__)

class STTModule:
    def __init__(self):
        self.model_size = "tiny.en"
        logger.info(f"Loading faster-whisper model: {self.model_size}")
        try:
            # Using CPU and int8 for maximum compatibility on unknown hardware
            self.model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
            logger.info("faster-whisper model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load faster-whisper model: {e}")
            self.model = None

    def transcribe(self, audio_file_path: str) -> str:
        """
        Transcribes the audio file and returns the combined text.
        """
        if not self.model:
            return ""
            
        try:
            segments, info = self.model.transcribe(audio_file_path, beam_size=5)
            text = " ".join([segment.text for segment in segments])
            return text.strip()
        except Exception as e:
            logger.error(f"Error transcribing audio: {e}")
            return ""

# Singleton instance
stt_module = STTModule()
