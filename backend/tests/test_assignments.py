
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


def test_teacher_can_create_assignment(client):
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Write a program to add two numbers.",
            "programming_language": "Python"
        }
    )

    assert response.status_code == 201
    assert response.get_json()["message"] == "Assignment created successfully"


def test_student_cannot_create_assignment(client):
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Write a program to add two numbers.",
            "programming_language": "Python"
        }
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_create_assignment(client):
    response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Write a program to add two numbers.",
            "programming_language": "Python"
        }
    )

    assert response.status_code == 401

def test_student_can_view_assignments(client):
    # Log in as teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Create an assignment
    client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Add two numbers.",
            "programming_language": "Python"
        }
    )

    # Log out teacher
    client.post("/api/auth/logout")

    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # View assignments
    response = client.get("/api/assignments/")

    assert response.status_code == 200
    assert len(response.get_json()["assignments"]) == 1
    assert response.get_json()["assignments"][0]["title"] == "Python Basics"

def test_student_can_view_assignment_details(client):
    # Log in as teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Create an assignment
    create_response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Add two numbers.",
            "programming_language": "Python"
        }
    )

    assignment_id = create_response.get_json()["assignment"]["id"]

    # Log out teacher
    client.post("/api/auth/logout")

    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # View individual assignment
    response = client.get(f"/api/assignments/{assignment_id}")

    assert response.status_code == 200
    assert response.get_json()["assignment"]["title"] == "Python Basics"
    assert response.get_json()["assignment"]["programming_language"] == "Python"

def test_teacher_can_create_question(client):
    # Log in as teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Create an assignment
    assignment_response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Python programming exercises.",
            "programming_language": "Python"
        }
    )

    assignment_id = assignment_response.get_json()["assignment"]["id"]

    # Create a question
    response = client.post(
        f"/api/assignments/{assignment_id}/questions",
        json={
            "title": "Addition of Two Numbers",
            "description": "Write a program to add two numbers.",
            "input_description": "Two integers.",
            "output_description": "Print their sum.",
            "marks": 10
        }
    )

    assert response.status_code == 201
    assert response.get_json()["message"] == "Question created successfully"
    assert response.get_json()["question"]["title"] == "Addition of Two Numbers"

def test_student_can_view_questions(client):
    # Log in as teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Create an assignment
    assignment_response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Python programming exercises.",
            "programming_language": "Python"
        }
    )

    assignment_id = assignment_response.get_json()["assignment"]["id"]

    # Create a question
    client.post(
        f"/api/assignments/{assignment_id}/questions",
        json={
            "title": "Addition",
            "description": "Add two numbers.",
            "marks": 10
        }
    )

    # Log out teacher
    client.post("/api/auth/logout")

    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # View questions
    response = client.get(
        f"/api/assignments/{assignment_id}/questions"
    )

    assert response.status_code == 200
    assert len(response.get_json()["questions"]) == 1
    assert response.get_json()["questions"][0]["title"] == "Addition"

def test_teacher_can_create_test_case_and_student_sees_only_visible_cases(client):
    # Log in as teacher
    client.post(
        "/api/auth/login",
        json={
            "email": "teacher@test.com",
            "password": "Teacher@123"
        }
    )

    # Create assignment
    assignment_response = client.post(
        "/api/assignments/",
        json={
            "title": "Python Basics",
            "description": "Python programming exercises.",
            "programming_language": "Python"
        }
    )

    assignment_id = assignment_response.get_json()["assignment"]["id"]

    # Create question
    question_response = client.post(
        f"/api/assignments/{assignment_id}/questions",
        json={
            "title": "Addition",
            "description": "Add two numbers.",
            "marks": 10
        }
    )

    question_id = question_response.get_json()["question"]["id"]

    # Create visible test case
    visible_response = client.post(
        f"/api/assignments/questions/{question_id}/test-cases",
        json={
            "input_data": "5 3",
            "expected_output": "8",
            "is_hidden": False
        }
    )

    assert visible_response.status_code == 201

    # Create hidden test case
    hidden_response = client.post(
        f"/api/assignments/questions/{question_id}/test-cases",
        json={
            "input_data": "10 20",
            "expected_output": "30",
            "is_hidden": True
        }
    )

    assert hidden_response.status_code == 201

    # Log out teacher
    client.post("/api/auth/logout")

    # Log in as student
    client.post(
        "/api/auth/login",
        json={
            "email": "student@test.com",
            "password": "Student@123"
        }
    )

    # View test cases
    response = client.get(
        f"/api/assignments/questions/{question_id}/test-cases"
    )

    assert response.status_code == 200

    test_cases = response.get_json()["test_cases"]

    assert len(test_cases) == 1
    assert test_cases[0]["input_data"] == "5 3"
    assert test_cases[0]["expected_output"] == "8"