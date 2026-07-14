from enum import Enum, auto

class VoiceState(Enum):
    IDLE = auto()
    LISTENING = auto()
    THINKING = auto()
    SPEAKING = auto()
    PAUSED = auto()
    MUTED = auto()
    READY = auto()

class VoiceStateManager:
    """Manages the current state of the voice engine to prevent feedback loops."""
    def __init__(self):
        self._current_state = VoiceState.READY

    def get_state(self) -> VoiceState:
        return self._current_state

    def set_state(self, new_state: VoiceState):
        # Prevent listening while speaking to avoid audio feedback
        if self._current_state == VoiceState.SPEAKING and new_state == VoiceState.LISTENING:
            return False 
        
        self._current_state = new_state
        return True

    def is_microphone_active(self) -> bool:
        return self._current_state in [VoiceState.LISTENING, VoiceState.READY]

    def is_speaking(self) -> bool:
        return self._current_state == VoiceState.SPEAKING
