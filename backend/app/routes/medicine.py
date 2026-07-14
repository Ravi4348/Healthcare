from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ..database.session import get_db
from pydantic import BaseModel
import logging
import os
import shutil
import tempfile
from backend.modules.perception import perception_module

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/scan", tags=["Scanning Services"])

# Strict Validation Schema for the API Response
class MedicineResponse(BaseModel):
    status: str
    medicine_name: str
    strength: str | None
    expiry_date: str | None
    ai_explanation: str

@router.post("/medicine", response_model=MedicineResponse)
async def scan_medicine(image: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Receives an image of a medicine strip, runs OCR, and returns AI-summarized details.
    """
    if not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")
        
    try:
        # Save uploaded image to a temporary file for processing
        fd, temp_path = tempfile.mkstemp(suffix=".jpg")
        with os.fdopen(fd, 'wb') as f:
            shutil.copyfileobj(image.file, f)
            
        # 1. Run alwaysAI Object Detection (via PerceptionModule)
        logger.info(f"Running object detection on {temp_path}")
        detections = perception_module.detect_medicines(temp_path)
        
        # 2. EasyOCR extraction
        logger.info(f"Running OCR on {temp_path}")
        ocr_results = perception_module.extract_text(temp_path)
        
        # Cleanup
        os.remove(temp_path)
        
        medicine_name = ocr_results.get("medicine_name", "Unknown")
        if medicine_name == "Unknown" and detections:
            # Fallback to the object detection label if OCR fails to find a name
            medicine_name = detections[0]["label"]
        
        return MedicineResponse(
            status="success",
            medicine_name=medicine_name,
            strength=ocr_results.get("dosage", "Unknown"),
            expiry_date=ocr_results.get("date", "Unknown"),
            ai_explanation=f"Detected: {len(detections)} objects. Raw text length: {len(ocr_results.get('raw_text', ''))}"
        )
        
    except Exception as e:
        logger.error(f"Failed to scan medicine: {e}")
        raise HTTPException(status_code=500, detail="Internal AI Engine Error")
