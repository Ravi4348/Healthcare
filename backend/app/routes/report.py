from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from ..database.session import get_db
from pydantic import BaseModel
import logging
import uuid
import os
import json
from backend.models import ScanHistory
from backend.modules.perception import perception_module
from backend.modules.reasoning import ai_reasoning_module
from backend.modules.translation import translation_module

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/scan", tags=["Scanning Services"])

class ReportResponse(BaseModel):
    status: str
    report_type: str | None
    key_findings: list[str]
    ai_summary: str

@router.post("/report")
async def scan_report(
    user_id: int = Form(...),
    language: str = Form("en"),
    image: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Receives an image of a medical report (e.g. blood test), runs OCR, translates, saves, and provides summary.
    """
    if not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File provided is not an image.")
        
    try:
        filename = f"report_{uuid.uuid4()}_{image.filename}"
        filepath = os.path.join("uploads", filename)
        with open(filepath, "wb") as buffer:
            buffer.write(await image.read())

        # Extract text via OCR
        ocr_result = perception_module.extract_text(filepath)
        
        # Generate summary using Ollama
        english_summary = ai_reasoning_module.generate_explanation(ocr_result, [], scan_type="report")
        
        # Translate
        final_summary = translation_module.translate(
            english_summary, 
            target_lang=language, 
            ocr_data=ocr_result, 
            yolo_data=[]
        )

        # Save to scan history db
        new_scan = ScanHistory(
            user_id=user_id,
            image_path=f"/uploads/{filename}",
            ocr_text=ocr_result.get("raw_text", ""),
            yolo_detections=json.dumps([]),
            ai_explanation=final_summary,
            language=language
        )
        db.add(new_scan)
        db.commit()
        db.refresh(new_scan)

        return {
            "status": "success",
            "report_type": "Medical Report",
            "key_findings": [ocr_result.get("raw_text", "No text found")[:200] + "..."],
            "ai_summary": final_summary,
            "explanation": final_summary
        }
        
    except Exception as e:
        logger.error(f"Failed to scan report: {e}")
        raise HTTPException(status_code=500, detail="Internal AI Engine Error")

