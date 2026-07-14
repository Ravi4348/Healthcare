import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    pin_hash = Column(String, nullable=False)  # Simple PIN hash
    face_encoding = Column(Text, nullable=True)  # JSON-encoded array of face vector embeddings
    preferred_language = Column(String, default="en")  # en, te, hi, ta

    scans = relationship("ScanHistory", back_populates="user")

class ScanHistory(Base):
    __tablename__ = "scan_histories"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    image_path = Column(String, nullable=True)
    ocr_text = Column(Text, nullable=True)
    yolo_detections = Column(Text, nullable=True)  # JSON string of detected objects
    ai_explanation = Column(Text, nullable=True)
    language = Column(String, default="en")

    user = relationship("User", back_populates="scans")
