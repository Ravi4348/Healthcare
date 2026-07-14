# NexCura – Care Beyond Vision

![NexCura Banner](https://via.placeholder.com/1200x400.png?text=NexCura+-+Care+Beyond+Vision)

## 1. Project Overview
**NexCura** is a production-ready, 100% Voice-First AI Healthcare Accessibility Companion. Designed explicitly for visually impaired individuals and the elderly, the application leverages local AI to empower users to independently manage their healthcare needs. From reading prescriptions to tracking medicines, NexCura ensures safety, privacy, and accessibility through a completely hands-free interface.

## 2. Problem Statement
Visually impaired individuals face significant challenges in managing personal healthcare. Reading small print on medicine labels, deciphering handwritten doctor prescriptions, and understanding complex medical lab reports often requires reliance on caregivers. Existing solutions either lack healthcare-specific intelligence, rely on privacy-invasive cloud APIs, or force users to navigate complex graphical interfaces that are fundamentally inaccessible.

## 3. Objectives
- To build a robust, completely voice-operated application that eliminates the need for manual UI navigation.
- To provide offline, privacy-first AI analysis using local LLMs.
- To accurately extract and summarize critical medical data from physical documents (Prescriptions, Medicines, Lab Reports).
- To eliminate audio feedback loops through intelligent microphone state management (Smart Conversation).

## 4. Features
- **Voice-First Navigation**: 100% of application features can be triggered via voice commands.
- **Smart Conversation**: The microphone strictly disables while the AI is speaking, preventing feedback loops.
- **Karaoke-Style UI Synchronization**: Live highlighting of text on the screen in sync with the Text-to-Speech output.
- **Medicine & Prescription Scanner**: Uses Computer Vision and OCR to read labels and warn about expiry dates and side effects.
- **Medical Report Summarizer**: Distills complex medical reports into simple, actionable summaries without hallucinating diagnoses.
- **High-Contrast Accessible UI**: Features Glassmorphism design, massive touch targets, and Screen Reader compatibility.
- **Facial Recognition Authentication**: Secure login and registration using local facial embeddings.
- **Multilingual Support**: Supports multiple languages (English, Hindi, Telugu, Tamil) using IndicTrans2 for inclusive accessibility.

## 5. Technology Stack
- **Frontend**: React, Vite, Tailwind CSS, Framer Motion, React Router.
- **Backend**: FastAPI, Python, SQLAlchemy, Uvicorn.
- **Database**: SQLite (Local, offline storage).
- **AI & LLM**: Ollama (Qwen2.5 Instruct).
- **Computer Vision**: OpenCV.
- **OCR Engine**: EasyOCR.
- **Speech Engine**: Faster Whisper (STT), pyttsx3 / Piper (TTS), Silero VAD (Voice Activity Detection).

## 6. System Architecture
NexCura operates on a decoupled client-server architecture.
1. **Frontend Layer**: React handles the UI state, audio recording, and animations.
2. **Backend API**: FastAPI routes requests asynchronously.
3. **Hardware Layer**: OpenCV captures and enhances camera frames; Silero VAD manages microphone chunks.
4. **Intelligence Layer**: EasyOCR extracts text, which is parsed by LangChain and passed to the local Ollama Qwen2.5 instance for strictly constrained medical summarization.

## 7. Folder Structure
```text
nexcura/
├── frontend/                     # React + Vite Application
│   ├── src/
│   │   ├── components/           # VoiceControlBar, Accessible Buttons
│   │   ├── layouts/              # MainLayout with Glassmorphism
│   │   ├── pages/                # Dashboard, Scanners, History
│   │   ├── contexts/             # VoiceContext
│   │   └── App.jsx
│   └── package.json
│
├── backend/                      # FastAPI Application
│   ├── app/
│   │   └── routes/               # FastAPI routers (report.py, prescription.py, medicine.py)
│   ├── modules/                  # Core Processing Modules
│   │   ├── auth.py               # Authentication and facial recognition
│   │   ├── perception.py         # OpenCV and YOLOv8 Vision & OCR
│   │   ├── reasoning.py          # AI logic (Ollama Qwen2.5)
│   │   ├── stt.py                # Speech-to-Text (Whisper)
│   │   ├── translation.py        # Translation (IndicTrans2)
│   │   └── tts.py                # Text-to-Speech
│   ├── database.py               # SQLite configuration
│   ├── language_manager.py       # i18n support
│   ├── models.py                 # SQLAlchemy Models
│   ├── requirements.txt
│   └── main.py
```

## 8. Database Schema
The local SQLite database (`nexcura.db`) consists of the following tables:
- **Users**: `id`, `username`, `pin_hash`, `face_encoding`, `preferred_language`
- **ScanHistory**: `id`, `user_id`, `timestamp`, `image_path`, `ocr_text`, `yolo_detections`, `ai_explanation`, `language`

## 9. API Documentation
All endpoints return standardized JSON: `{"status": "...", "message": "...", "data": {...}}`.
- **`GET /api/languages`**: Returns localized user strings.
- **`POST /api/auth/register`**: Registers a new user profile with face embeddings and PIN.
- **`POST /api/auth/login-face`**: Logs in user by verifying camera facial snapshot.
- **`POST /api/auth/login-pin`**: Fallback PIN login endpoint.
- **`POST /api/auth/language`**: Saves user preferred language.
- **`POST /api/perception/guidance`**: Provides frame-by-frame camera guidance for capture.
- **`POST /api/perception/analyze`**: Main endpoint to analyze medicines, run AI explanation and translation.
- **`POST /api/scan/report`**: Scans and summarizes medical reports.
- **`POST /api/scan/prescription`**: Scans and summarizes prescriptions.
- **`POST /api/scan/medicine`**: Scans and summarizes medicines.
- **`GET /api/history`**: Retrieves past scans for the user.
- **`GET /api/history/search`**: Searches past scans using voice terms.
- **`POST /api/tts`**: Generates offline Text-to-Speech audio.
- **`POST /api/stt/transcribe`**: Transcribes speech audio using Whisper.

## 10. AI Workflow
1. Raw OCR text is passed to the `PromptManager`.
2. Strict rules are appended (e.g., "Do not diagnose", "Use simple language").
3. Context is sent to local Ollama (`Qwen2.5`).
4. The generated explanation is validated against safety parameters before returning to the user.

## 11. OCR Workflow
1. User requests a scan via voice.
2. OpenCV activates the camera and evaluates frames for blur (Laplacian variance) and brightness.
3. Once a clear frame is detected, it is auto-captured.
4. `EasyOCR` extracts text blocks.
5. If average confidence is below the threshold, the system aborts and politely requests a rescan.

## 12. Voice Workflow
1. **Silero VAD** detects speech presence to trim silence.
2. **Faster Whisper** converts audio to text.
3. `voice_commands.py` uses Regex to map the text to a strict system `Intent`.
4. The system executes the Intent (e.g., routing to the OCR scanner).
5. The system transitions to `SPEAKING` state, locking the microphone.
6. **pyttsx3** outputs the AI response audio.
7. System returns to `READY` state, unlocking the microphone.

## 13. Installation Guide

### Prerequisites
- Python 3.10+
- Node.js 18+
- [Ollama](https://ollama.ai/) installed locally.

### Setup Steps
1. **Start Ollama**
   ```bash
   ollama run qwen2.5
   ```
2. **Setup Dependencies**
   First, setup the Python backend virtual environment:
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate
   pip install -r requirements.txt
   cd ..
   ```
   Then, install the root and frontend dependencies:
   ```bash
   npm install
   cd frontend
   npm install
   cd ..
   ```
3. **Start the Application**
   From the project root directory, run a single command to start both the Frontend and Backend:
   ```bash
   npm run dev
   ```
   *(Alternatively, Windows users can simply double-click the `start.bat` file in the root directory).*

4. Access the application at `http://localhost:5173`.

## 14. Future Scope
- **Integration with Wearables**: Connecting NexCura to smart glasses (e.g., Ray-Ban Meta) for truly hands-free camera access.
- **Multilingual TTS**: Expanding the offline Text-to-Speech capabilities to support seamless regional dialects using advanced models like Indic-TTS.
- **Emergency Geolocation**: Automatically sharing the user's live GPS coordinates with caregivers during an emergency.

## 15. Conclusion
NexCura successfully bridges the gap between complex healthcare data and visually impaired individuals. By tightly integrating modern Computer Vision, local AI, and a strictly managed Voice Engine, it provides a secure, private, and highly accessible solution that restores independence to its users.
