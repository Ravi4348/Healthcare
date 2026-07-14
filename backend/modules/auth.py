import os
import hashlib
import json
import logging
import numpy as np

logger = logging.getLogger(__name__)

# Try to import face_recognition. If not available, we simulate face embedding verification.
try:
    import face_recognition
    HAS_FACE_RECOGNITION = True
except ImportError:
    HAS_FACE_RECOGNITION = False
    logger.warning("face_recognition package is not installed. Face login will use simulation logic.")


def hash_pin(pin: str) -> str:
    """Hashes a PIN using SHA-256."""
    return hashlib.sha256(pin.encode("utf-8")).hexdigest()


class AuthModule:
    def __init__(self):
        pass

    def extract_face_embedding(self, image_path: str) -> list:
        """
        Extracts face embedding from an image file.
        Returns a list of 128 floats, or None if no face is found.
        """
        if not HAS_FACE_RECOGNITION:
            logger.error("face_recognition is not available. Please install dlib and face_recognition.")
            return None

        try:
            if not os.path.exists(image_path):
                return None

            image = face_recognition.load_image_file(image_path)
            embeddings = face_recognition.face_encodings(image)
            if embeddings:
                return embeddings[0].tolist()  # Return the first face's embedding
            return None
        except Exception as e:
            logger.error(f"Error in face embedding extraction: {e}")
            return None

    def verify_face(self, login_image_path: str, stored_users: list) -> dict:
        """
        Compares login face embedding against all registered users' embeddings.
        Returns the matching user if found, else None.
        """
        current_embedding = self.extract_face_embedding(login_image_path)
        if not current_embedding:
            return {"status": "no_face", "user": None}

        if not HAS_FACE_RECOGNITION:
            logger.error("face_recognition is not available.")
            return {"status": "no_match", "user": None}

        try:
            curr_arr = np.array(current_embedding)
            best_match_user = None
            min_distance = 0.6  # Standard threshold for face_recognition

            for user in stored_users:
                if not user.face_encoding:
                    continue
                stored_emb = json.loads(user.face_encoding)
                stored_arr = np.array(stored_emb)
                
                # Compute Euclidean distance
                distance = np.linalg.norm(curr_arr - stored_arr)
                if distance < min_distance:
                    min_distance = distance
                    best_match_user = user

            if best_match_user:
                logger.info(f"Face matched user: {best_match_user.username} (dist: {min_distance:.4f})")
                return {"status": "success", "user": best_match_user}
            
            return {"status": "no_match", "user": None}

        except Exception as e:
            logger.error(f"Error in face verification: {e}")
            return {"status": "error", "user": None}

# Singleton instance
auth_module = AuthModule()
