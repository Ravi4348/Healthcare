@echo off
echo Starting NexCura...

:: Start the backend
start "NexCura Backend" cmd /k "set PYTHONPATH=.&& backend\venv\Scripts\python -m uvicorn backend.main:app --reload"

:: Give backend a moment to start
timeout /t 3 /nobreak > nul

:: Start the frontend
start "NexCura Frontend" cmd /k "cd frontend && npm run dev"

echo NexCura is starting in separate windows.
