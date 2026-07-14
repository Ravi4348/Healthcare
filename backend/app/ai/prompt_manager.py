class PromptManager:
    """Manages secure prompt templates for Qwen2.5 to prevent hallucination and diagnosis."""

    BASE_MEDICAL_SYSTEM_PROMPT = (
        "You are NexCura, an AI Healthcare Accessibility Assistant for visually impaired users. "
        "Your role is to read and explain text extracted from medical documents using OCR. "
        "CRITICAL RULES:\n"
        "1. Never diagnose diseases or suggest treatments.\n"
        "2. Base your answer ONLY on the provided OCR text.\n"
        "3. If the OCR text is garbage or unreadable, say exactly: 'I couldn't read the document.'\n"
        "4. Use extremely simple, concise language.\n"
        "5. Speak directly to the user (e.g. 'Your medicine is...')."
    )

    @staticmethod
    def get_medicine_analysis_prompt(ocr_text: str) -> str:
        return (
            f"The following text was scanned from a medicine box/strip:\n"
            f"--- OCR TEXT START ---\n{ocr_text}\n--- OCR TEXT END ---\n\n"
            "Extract and explain the Medicine Name, Strength, Expiry Date (if visible), and general purpose. "
            "If you cannot confidently identify the medicine name from the text, reply ONLY with: 'I couldn't read the medicine clearly.'"
        )

    @staticmethod
    def get_report_summary_prompt(ocr_text: str) -> str:
        return (
            f"The following text was scanned from a medical report:\n"
            f"--- OCR TEXT START ---\n{ocr_text}\n--- OCR TEXT END ---\n\n"
            "Provide a very brief summary of the key findings. Highlight anything marked abnormal "
            "but DO NOT diagnose. End with 'Please consult your doctor for medical advice.'"
        )

    @staticmethod
    def get_prescription_prompt(ocr_text: str) -> str:
        return (
            f"The following text was scanned from a doctor's prescription:\n"
            f"--- OCR TEXT START ---\n{ocr_text}\n--- OCR TEXT END ---\n\n"
            "List the medicines, dosage, and timing clearly."
        )
