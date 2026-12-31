import pytest

from app import create_app
from app.extensions import db
from app.models import User, Assignment, Question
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

        assignment = Assignment(
            title="Python Basics",
            description="Python programming exercises.",
            programming_language="Python",
            teacher_id=teacher.id
        )

        db.session.add(assignment)
        db.session.commit()

        question = Question(
            assignment_id=assignment.id,
            title="Addition",
            description="Add two numbers.",
            marks=10
        )

        db.session.add(question)
        db.session.commit()

        yield app.test_client()

        db.session.remove()
        db.drop_all()


def test_student_can_submit_code(client):
    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # Submit code
    response = client.post(
        "/api/submissions/",
        json={
            "question_id": 1,
            "source_code": "a, b = map(int, input().split())\nprint(a + b)",
            "programming_language": "Python"
        }
    )

    assert response.status_code == 201
    assert response.get_json()["message"] == "Code submitted successfully"
    assert response.get_json()["submission"]["status"] == "pending"

def test_student_can_view_submission_history(client):

    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # Submit code first
    client.post(
        "/api/submissions/",
        json={
            "question_id": 1,
            "source_code": "print(8)",
            "programming_language": "Python"
        }
    )

    # View submission history
    response = client.get("/api/submissions/history")

    assert response.status_code == 200

    data = response.get_json()

    assert len(data["submissions"]) == 1
    assert data["submissions"][0]["question_title"] == "Addition"
    assert data["submissions"][0]["status"] == "pending"