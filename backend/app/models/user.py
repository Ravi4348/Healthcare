from sqlalchemy import Column, String
from sqlalchemy.orm import relationship
from .base import Base, TimestampMixin

class User(Base, TimestampMixin):
    __tablename__ = "users"

    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=True)
    pin_hash = Column(String(255), nullable=True)
    face_encoding = Column(String, nullable=True)

    # Relationships
    # settings = relationship("Settings", back_populates="user", uselist=False, cascade="all, delete-orphan")
    # prescriptions = relationship("Prescription", back_populates="user", cascade="all, delete-orphan")
    # medicines = relationship("Medicine", back_populates="user", cascade="all, delete-orphan")
    # reports = relationship("MedicalReport", back_populates="user", cascade="all, delete-orphan")
    # history = relationship("History", back_populates="user", cascade="all, delete-orphan")
    # conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
