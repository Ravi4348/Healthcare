from enum import Enum
import re

class Intent(Enum):
    SCAN_PRESCRIPTION = "scan_prescription"
    SCAN_MEDICINE = "scan_medicine"
    READ_REPORT = "read_report"
    HISTORY = "history"
    SETTINGS = "settings"
    EMERGENCY = "emergency"
    PAUSE = "pause"
    RESUME = "resume"
    REPLAY = "replay"
    REPEAT = "repeat"
    STOP = "stop"
    MUTE_MIC = "mute_mic"
    UNMUTE_MIC = "unmute_mic"
    INCREASE_VOL = "increase_vol"
    DECREASE_VOL = "decrease_vol"
    READ_FASTER = "read_faster"
    READ_SLOWER = "read_slower"
    GO_HOME = "go_home"
    EXPLAIN_AGAIN = "explain_again"
    READ_DOSAGE = "read_dosage"
    READ_PRECAUTIONS = "read_precautions"
    READ_SIDE_EFFECTS = "read_side_effects"
    UNKNOWN = "unknown"

class CommandParser:
    """Parses transcribed text to detect user intents."""
    
    # Simple keyword mapping for intent detection
    INTENT_MAP = {
        r'\bscan prescription\b': Intent.SCAN_PRESCRIPTION,
        r'\bscan medicine\b': Intent.SCAN_MEDICINE,
        r'\bread report\b': Intent.READ_REPORT,
        r'\bhistory\b': Intent.HISTORY,
        r'\bsettings\b': Intent.SETTINGS,
        r'\bemergency\b': Intent.EMERGENCY,
        r'\bpause\b': Intent.PAUSE,
        r'\bresume\b': Intent.RESUME,
        r'\breplay\b': Intent.REPLAY,
        r'\brepeat\b': Intent.REPEAT,
        r'\bstop\b': Intent.STOP,
        r'\bmute\b': Intent.MUTE_MIC,
        r'\bunmute\b': Intent.UNMUTE_MIC,
        r'\bvolume up\b|\bincrease volume\b': Intent.INCREASE_VOL,
        r'\bvolume down\b|\bdecrease volume\b': Intent.DECREASE_VOL,
        r'\bfaster\b': Intent.READ_FASTER,
        r'\bslower\b': Intent.READ_SLOWER,
        r'\bhome\b|\bdashboard\b': Intent.GO_HOME,
        r'\bexplain again\b': Intent.EXPLAIN_AGAIN,
        r'\bdosage\b': Intent.READ_DOSAGE,
        r'\bprecautions\b': Intent.READ_PRECAUTIONS,
        r'\bside effects\b': Intent.READ_SIDE_EFFECTS,
    }

    @classmethod
    def parse(cls, text: str) -> Intent:
        """Analyzes transcript and returns the detected Intent."""
        text = text.lower()
        
        for pattern, intent in cls.INTENT_MAP.items():
            if re.search(pattern, text):
                return intent
                
        return Intent.UNKNOWN
