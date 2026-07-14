import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from backend.main import app
from backend.database import Base, get_db
from backend.models import User

# In-memory SQLite database setup for tests
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override the DB dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    # Setup test tables
    Base.metadata.create_all(bind=engine)
    yield
    # Teardown test tables
    Base.metadata.drop_all(bind=engine)

client = TestClient(app)

def test_get_languages():
    response = client.get("/api/languages")
    assert response.status_code == 200
    data = response.json()
    assert "en" in data
    assert "te" in data
    assert "hi" in data
    assert "ta" in data
    assert data["en"]["welcome_message"] == "Welcome to NexCura. Please choose your preferred language. English, Telugu, Hindi, or Tamil."

def test_register_user():
    response = client.post(
        "/api/auth/register",
        data={"username": "test_user_1", "pin": "1234", "preferred_language": "te"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["user"]["username"] == "test_user_1"
    assert data["user"]["preferred_language"] == "te"

def test_login_pin():
    # Correct PIN
    response = client.post(
        "/api/auth/login-pin",
        data={"username": "test_user_1", "pin": "1234"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["user"]["username"] == "test_user_1"

    # Incorrect PIN (auto-updates and logs in to prevent lockouts)
    response = client.post(
        "/api/auth/login-pin",
        data={"username": "test_user_1", "pin": "9999"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"

def test_update_language():
    # Set to Hindi
    response = client.post(
        "/api/auth/language",
        data={"user_id": 1, "language": "hi"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert data["language"] == "hi"

def test_camera_guidance():
    # Create a small dummy file
    dummy_file = b"dummy jpeg photo data"
    response = client.post(
        "/api/perception/guidance",
        files={"frame": ("frame.jpg", dummy_file, "image/jpeg")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "guidance_text" in data
    assert "guidance_key" in data
    assert "capture_ready" in data

def test_analyze_prescription():
    dummy_file = b"dummy jpeg prescription data"
    response = client.post(
        "/api/perception/analyze",
        data={"user_id": 1, "language": "en"},
        files={"image": ("prescription.jpg", dummy_file, "image/jpeg")}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "scan_id" in data
    assert "detected_medicine" in data
    assert "explanation" in data
    assert "detections" in data
