from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from ..database.session import get_db
from pydantic import BaseModel
import logging
import logging
import uuid
import os
from backend.modules.perception import perception_module
from backend.modules.reasoning import ai_reasoning_module
router = APIRouter(prefix="/api/scan", tags=["Scanning Services"])

class PrescriptionResponse(BaseModel):
    status: str
    doctor_name: str | None
    medicines: list[str]
    dosages: list[str]
    ai_explanation: str

@router.post("/prescription", response_model=PrescriptionResponse)
async def scan_prescription(image: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Receives an image of a prescription, runs OCR, and extracts dosage information.
    """
    if not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")
        
    try:
        # Save the file temporarily
        filename = f"prescription_{uuid.uuid4()}_{image.filename}"
        filepath = os.path.join("uploads", filename)
        with open(filepath, "wb") as buffer:
            buffer.write(await image.read())

        # Extract text via OCR
        ocr_result = perception_module.extract_text(filepath)
        
        # Generate summary using Ollama
        ai_explanation = ai_reasoning_module.generate_explanation(ocr_result, [])
        
        if os.path.exists(filepath):
            os.remove(filepath)

        return PrescriptionResponse(
            status="success",
            doctor_name=ocr_result.get("doctor_notes", "Unknown Doctor"),
            medicines=[ocr_result.get("medicine_name", "Unknown Medicine")],
            dosages=[ocr_result.get("dosage", "Unknown Dosage")],
            ai_explanation=ai_explanation
        )
    except Exception as e:
        logger.error(f"Failed to scan prescription: {e}")
        raise HTTPException(status_code=500, detail="Internal AI Engine Error")
