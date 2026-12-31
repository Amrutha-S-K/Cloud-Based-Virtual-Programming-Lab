from flask import Blueprint, jsonify, session

from app.extensions import db
from app.models import User, Assignment, Question, Submission

from app.routes.decorators import (
    login_required,
    role_required
)

dashboard_bp = Blueprint(
    "dashboard",
    __name__,
    url_prefix="/api/dashboard"
)


# Accessible to any logged-in user
@dashboard_bp.route("/profile", methods=["GET"])
@login_required
def profile():
    return jsonify(message="You are logged in successfully")


# Accessible only to teachers
@dashboard_bp.route("/teacher", methods=["GET"])
@role_required("teacher")
def teacher_dashboard():
    return jsonify(message="Welcome to Teacher Dashboard")


# Accessible only to students
@dashboard_bp.route("/student", methods=["GET"])
@role_required("student")
def student_dashboard():
    return jsonify(message="Welcome to Student Dashboard")


# Teacher: View student submissions
@dashboard_bp.route("/teacher/submissions", methods=["GET"])
@role_required("teacher")
def teacher_submissions():

    results = db.session.query(
        Submission,
        User,
        Question,
        Assignment
    ).join(
        User, Submission.student_id == User.id
    ).join(
        Question, Submission.question_id == Question.id
    ).join(
        Assignment, Question.assignment_id == Assignment.id
    ).filter(
        Assignment.teacher_id == session["user_id"]
    ).order_by(
        Submission.submitted_at.desc()
    ).all()

    submission_list = []

    for submission, student, question, assignment in results:
        submission_list.append({
            "submission_id": submission.id,
            "student_name": student.name,
            "student_email": student.email,
            "assignment_title": assignment.title,
            "question_title": question.title,
            "programming_language": submission.programming_language,
            "status": submission.status,
            "score": submission.score,
            "maximum_marks": question.marks,
            "submitted_at": (
                submission.submitted_at.isoformat()
                if submission.submitted_at else None
            )
        })

    return jsonify(
        submissions=submission_list
    ), 200