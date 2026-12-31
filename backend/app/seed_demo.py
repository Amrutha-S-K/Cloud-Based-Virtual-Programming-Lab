from app import create_app
from app.extensions import db
from app.models import (
    User,
    Assignment,
    Question,
    TestCase,
    Submission,
    Feedback
)
from werkzeug.security import generate_password_hash

app = create_app()

with app.app_context():

    # Create demonstration teacher
    teacher = User.query.filter_by(
        email="teacher@example.com"
    ).first()

    if not teacher:
        teacher = User(
            name="Demo Teacher",
            email="teacher@example.com",
            password_hash=generate_password_hash("Teacher@123"),
            role="teacher"
        )
        db.session.add(teacher)

    # Create demonstration student
    student = User.query.filter_by(
        email="student@example.com"
    ).first()

    if not student:
        student = User(
            name="Demo Student",
            email="student@example.com",
            password_hash=generate_password_hash("Student@123"),
            role="student"
        )
        db.session.add(student)

    db.session.flush()

    # Create assignment
    assignment = Assignment.query.filter_by(
        title="Python Basics Assignment"
    ).first()

    if not assignment:
        assignment = Assignment(
            title="Python Basics Assignment",
            description="Practice basic Python programming.",
            programming_language="Python",
            teacher_id=teacher.id
        )
        db.session.add(assignment)
        db.session.flush()

    # Create question
    question = Question.query.filter_by(
        title="Addition of Two Numbers",
        assignment_id=assignment.id
    ).first()

    if not question:
        question = Question(
            assignment_id=assignment.id,
            title="Addition of Two Numbers",
            description="Write a Python program to add two numbers.",
            input_description="Two integers separated by a space.",
            output_description="Print their sum.",
            marks=10
        )
        db.session.add(question)
        db.session.flush()

    # Create test cases
    if not TestCase.query.filter_by(question_id=question.id).first():
        db.session.add_all([
            TestCase(
                question_id=question.id,
                version=1,
                input_data="5 3",
                expected_output="8",
                is_hidden=False
            ),
            TestCase(
                question_id=question.id,
                version=1,
                input_data="10 20",
                expected_output="30",
                is_hidden=True
            )
        ])

    db.session.flush()

    # Create student submission
    submission = Submission.query.filter_by(
        student_id=student.id,
        question_id=question.id
    ).first()

    if not submission:
        submission = Submission(
            student_id=student.id,
            question_id=question.id,
            source_code="a, b = map(int, input().split())\nprint(a + b)",
            programming_language="Python",
            status="evaluated",
            score=10
        )
        db.session.add(submission)
        db.session.flush()

    # Create AI feedback
    if not Feedback.query.filter_by(
        submission_id=submission.id
    ).first():
        feedback = Feedback(
            submission_id=submission.id,
            feedback_text="Your program correctly adds two numbers.",
            suggestions="Continue practising Python input and output."
        )
        db.session.add(feedback)

    db.session.commit()

    print("Demo records created successfully!")
    print("Teacher, student, assignment, question, test cases,")
    print("submission and feedback are stored in the database.")