import pytest

from app import create_app
from app.extensions import db
from app.models import User
from werkzeug.security import generate_password_hash


@pytest.fixture
def client():
    app = create_app({
        "TESTING": True,
        "SECRET_KEY": "test-only-secret-key",
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "WTF_CSRF_ENABLED": False
    })

    with app.app_context():
        db.create_all()

        teacher = User(
            name="Test Teacher",
            email="teacher@test.com",
            password_hash=generate_password_hash("Teacher@123"),
            role="teacher"
        )

        student = User(
            name="Test Student",
            email="student@test.com",
            password_hash=generate_password_hash("Student@123"),
            role="student"
        )

        db.session.add_all([teacher, student])
        db.session.commit()

        yield app.test_client()

        db.session.remove()
        db.drop_all()

def test_student_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "New Student",
            "email": "newstudent@test.com",
            "password": "Student@123"
        }
    )

    assert response.status_code == 201
    assert response.get_json()["message"] == "Student registered successfully"

def test_student_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    assert response.status_code == 200
    assert response.get_json()["message"] == "Login successful"
    assert response.get_json()["user"]["role"] == "student"

def test_login_with_wrong_password(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "WrongPassword123"
        }
    )

    assert response.status_code == 401
    assert response.get_json()["error"] == "Invalid email or password"

def test_duplicate_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Another Student",
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    assert response.status_code == 409
    assert response.get_json()["error"] == "Email already registered"

def test_student_logout(client):
    # First, log in
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # Then, log out
    response = client.post("/api/auth/logout")

    assert response.status_code == 200
    assert response.get_json()["message"] == "Logout successful"

    # Verify that the session is cleared
    with client.session_transaction() as session:
        assert "user_id" not in session

def test_student_role_access(client):
    # Log in as a student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # Student can access student dashboard
    student_response = client.get("/api/dashboard/student")
    assert student_response.status_code == 200

    # Student cannot access teacher dashboard
    teacher_response = client.get("/api/dashboard/teacher")
    assert teacher_response.status_code == 403

def test_teacher_role_access(client):
    # Log in as a teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Teacher can access teacher dashboard
    teacher_response = client.get("/api/dashboard/teacher")
    assert teacher_response.status_code == 200

    # Teacher cannot access student-only dashboard
    student_response = client.get("/api/dashboard/student")
    assert student_response.status_code == 403

def test_unauthenticated_access(client):
    response = client.get("/api/dashboard/profile")

    assert response.status_code == 401
    assert response.get_json()["error"] == "Authentication required"

def test_registration_with_invalid_email(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Student",
            "email": "invalid-email",
            "password": "Student@123"
        }
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "Invalid email format"

def test_registration_with_missing_fields(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Student",
            "email": "teststudent@example.com"
        }
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == "All fields are required"

def test_registration_with_short_password(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Student",
            "email": "shortpass@example.com",
            "password": "12345"
        }
    )

    assert response.status_code == 400
    assert response.get_json()["error"] == (
        "Password must contain at least 8 characters"
    )