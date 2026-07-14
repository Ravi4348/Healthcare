import os
import json
import logging

logger = logging.getLogger(__name__)

class LanguageResourceManager:
    def __init__(self, languages_dir="backend/languages"):
        self.languages_dir = languages_dir
        self.resources = {}
        self.load_all_languages()

    def load_all_languages(self):
        supported_langs = ["en", "te", "hi", "ta"]
        for lang in supported_langs:
            filepath = os.path.join(self.languages_dir, f"{lang}.json")
            if os.path.exists(filepath):
                try:
                    with open(filepath, "r", encoding="utf-8") as f:
                        self.resources[lang] = json.load(f)
                    logger.info(f"Loaded language resource: {lang}")
                except Exception as e:
                    logger.error(f"Error loading {lang}.json: {e}")
                    self.resources[lang] = {}
            else:
                logger.warning(f"Language resource file not found: {filepath}")
                self.resources[lang] = {}

        # Default fallback is English
        if "en" not in self.resources:
            self.resources["en"] = {}

    def get_string(self, key: str, lang: str = "en") -> str:
        # Normalize language code (e.g. 'en-US' -> 'en')
        lang = lang.split("-")[0].lower()
        if lang not in self.resources:
            lang = "en"
        
        # Get translation, fallback to English, then to the key itself
        translations = self.resources.get(lang, {})
        if key in translations:
            return translations[key]
        
        fallback_translations = self.resources.get("en", {})
        return fallback_translations.get(key, key)

    def get_all_resources(self):
        return self.resources

# Singleton instance
language_manager = LanguageResourceManager()
