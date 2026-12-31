import json

from flask import Blueprint, request, jsonify, session, current_app
import requests

from app.extensions import db
from app.models import Submission, Question, TestCase, Feedback, Assignment
from app.routes.decorators import role_required
from app.ai_service import generate_code_feedback


submissions_bp = Blueprint(
    "submissions",
    __name__,
    url_prefix="/api/submissions"
)


# Submit programming code (Student only)
@submissions_bp.route("/", methods=["POST"])
@role_required("student")
def create_submission():

    data = request.get_json(silent=True) or {}

    question_id = data.get("question_id")
    source_code = data.get("source_code", "")
    programming_language = data.get("programming_language", "Python")

    if not isinstance(question_id, int) or isinstance(question_id, bool):
        return jsonify(error="Valid question ID is required"), 400

    if not isinstance(source_code, str) or not isinstance(programming_language, str):
        return jsonify(error="Code and language must contain text"), 400

    if not source_code.strip():
        return jsonify(error="Source code is required"), 400

    if len(source_code) > 50000:
        return jsonify(error="Source code is too large"), 400

    if programming_language not in ["Python", "Java", "C", "C++"]:
        return jsonify(error="Unsupported programming language"), 400

    question = db.session.get(Question, question_id)

    if not question:
        return jsonify(error="Question not found"), 404

    submission = Submission(
        student_id=session["user_id"],
        question_id=question_id,
        source_code=source_code,
        programming_language=programming_language,
        status="pending"
    )

    db.session.add(submission)
    db.session.commit()

    return jsonify(
        message="Code submitted successfully",
        submission={
            "id": submission.id,
            "question_id": submission.question_id,
            "programming_language": submission.programming_language,
            "status": submission.status,
            "score": submission.score
        }
    ), 201

# View submission history (Student only)
@submissions_bp.route("/history", methods=["GET"])
@role_required("student")
def submission_history():

    submissions = Submission.query.filter_by(
        student_id=session["user_id"]
    ).order_by(
        Submission.submitted_at.desc()
    ).all()

    history = []

    for submission in submissions:
        history.append({
            "id": submission.id,
            "question_id": submission.question_id,
            "question_title": submission.question.title,
            "programming_language": submission.programming_language,
            "status": submission.status,
            "score": submission.score,
            "submitted_at": submission.submitted_at.isoformat()
        })

    return jsonify(
        submissions=history
    ), 200



# Run programming code using OnlineCompiler (Student only)
@submissions_bp.route("/run", methods=["POST"])
@role_required("student")
def run_code():

    data = request.get_json(silent=True) or {}

    source_code = data.get("source_code", "")
    programming_language = data.get("programming_language", "Python")
    stdin = data.get("stdin", "")

    if not isinstance(source_code, str) or not source_code.strip():
        return jsonify(error="Source code is required"), 400

    if len(source_code) > 50000:
        return jsonify(error="Source code is too large"), 400

    if programming_language != "Python":
        return jsonify(error="Only Python execution is currently supported"), 400

    if not isinstance(stdin, str) or len(stdin) > 10000:
        return jsonify(error="Invalid program input"), 400

    api_key = current_app.config.get("ONLINECOMPILER_API_KEY", "")

    if not api_key:
        return jsonify(error="Code execution API key is not configured"), 503

    payload = {
        "compiler": "python-3.14",
        "code": source_code,
        "input": stdin,
        "time_limit": 5
    }

    headers = {
        "Authorization": api_key,
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(
            "https://api.onlinecompiler.io/api/run-code-sync/",
            json=payload,
            headers=headers,
            timeout=45
        )

        response.raise_for_status()
        result = response.json()

        return jsonify(
            status=result.get("status", "unknown"),
            stdout=result.get("output", ""),
            stderr=result.get("error", ""),
            exit_code=result.get("exit_code"),
            time=result.get("time"),
            memory=result.get("memory")
        ), 200

    except requests.exceptions.Timeout:
        return jsonify(error="Code execution service timed out"), 504

    except requests.exceptions.HTTPError:
        current_app.logger.exception("OnlineCompiler returned an HTTP error")
        return jsonify(error="Code execution service rejected the request"), 502

    except requests.exceptions.RequestException:
        current_app.logger.exception("OnlineCompiler connection failed")
        return jsonify(error="Unable to connect to the code execution service"), 502

    except ValueError:
        return jsonify(error="Invalid response from code execution service"), 502


# Automatically evaluate student code against all test cases
@submissions_bp.route("/evaluate", methods=["POST"])
@role_required("student")
def evaluate_code():

    data = request.get_json(silent=True) or {}

    question_id = data.get("question_id")
    source_code = data.get("source_code", "")
    programming_language = data.get("programming_language", "Python")

    if not isinstance(question_id, int) or isinstance(question_id, bool):
        return jsonify(error="Valid question ID is required"), 400

    if not isinstance(source_code, str) or not source_code.strip():
        return jsonify(error="Source code is required"), 400

    if len(source_code) > 50000:
        return jsonify(error="Source code is too large"), 400

    if programming_language != "Python":
        return jsonify(error="Only Python evaluation is currently supported"), 400

    question = db.session.get(Question, question_id)

    if not question:
        return jsonify(error="Question not found"), 404

    test_cases = TestCase.query.filter_by(
        question_id=question_id
    ).order_by(TestCase.id.asc()).all()

    if not test_cases:
        return jsonify(error="No test cases available"), 400

    if len(test_cases) > 32:
        return jsonify(error="Maximum 32 test cases allowed per evaluation"), 400

    api_key = current_app.config.get("ONLINECOMPILER_API_KEY", "")

    if not api_key:
        return jsonify(error="Code execution API key is not configured"), 503

    tests = []

    for test_case in test_cases:
        tests.append({
            "input": test_case.input_data or "",
            "expected_output": test_case.expected_output,
            "hidden": test_case.is_hidden
        })

    payload = {
        "compiler": "python-3.14",
        "code": source_code,
        "tests": tests,
        "scoring": "percent",
        "checker": "trim",
        "time_limit": 5
    }

    headers = {
        "Authorization": api_key,
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(
            "https://api.onlinecompiler.io/api/run-tests/",
            json=payload,
            headers=headers,
            timeout=65
        )

        response.raise_for_status()
        result = response.json()

        percentage = result.get("score")

        if not isinstance(percentage, (int, float)):
            return jsonify(error="Evaluation result is incomplete"), 502

        percentage = max(0, min(100, percentage))
        earned_marks = round(question.marks * percentage / 100, 2)

        submission = Submission(
            student_id=session["user_id"],
            question_id=question_id,
            source_code=source_code,
            programming_language=programming_language,
            status="evaluated",
            score=earned_marks
        )

        db.session.add(submission)
        db.session.commit()

        test_results = []

        for index, test_result in enumerate(result.get("tests", [])):
            item = {
                "test_case": index + 1,
                "verdict": test_result.get("verdict"),
                "hidden": test_result.get("hidden", False)
            }

            if not item["hidden"]:
                item["output"] = test_result.get("output", "")
                item["error"] = test_result.get("error", "")

            test_results.append(item)

        submission.test_results = json.dumps(test_results)
        db.session.commit()
        return jsonify(
            message="Code evaluated successfully",
            submission_id=submission.id,
            status=result.get("verdict"),
            passed=result.get("passed"),
            total=result.get("total"),
            percentage=percentage,
            earned_marks=earned_marks,
            maximum_marks=question.marks,
            tests=test_results
        ), 200

    except requests.exceptions.Timeout:
        return jsonify(error="Evaluation service timed out"), 504

    except requests.exceptions.RequestException:
        current_app.logger.exception("OnlineCompiler evaluation failed")
        return jsonify(error="Unable to connect to evaluation service"), 502

    except ValueError:
        return jsonify(error="Invalid evaluation response"), 502

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Evaluation failed")
        return jsonify(error="Unable to complete code evaluation"), 500

# Generate AI feedback for a student's evaluated submission
@submissions_bp.route("/feedback", methods=["POST"])
@role_required("student")
def get_ai_feedback():

    data = request.get_json(silent=True) or {}
    submission_id = data.get("submission_id")

    if not submission_id:
        return jsonify(error="Submission ID is required"), 400

    submission = Submission.query.filter_by(
        id=submission_id,
        student_id=session["user_id"]
    ).first()

    if not submission:
        return jsonify(error="Submission not found"), 404

    if submission.status != "evaluated":
        return jsonify(error="Evaluate your code before requesting AI feedback"), 400

    try:
        feedback = generate_code_feedback(
            source_code=submission.source_code,
            question_description=submission.question.description,
            execution_status=submission.status
        )

        feedback_record = Feedback(
            submission_id=submission.id,
            feedback_text=(
                json.dumps(feedback)
                if isinstance(feedback, (dict, list))
                else str(feedback)
            )
        )

        db.session.add(feedback_record)
        db.session.commit()

        return jsonify(
            message="AI feedback generated successfully",
            feedback=feedback
        ), 200

    except Exception as error:
        print("AI FEEDBACK ERROR:", type(error).__name__, str(error))
        return jsonify(
            error="Unable to generate AI feedback. Please try again."
        ), 503

# View an individual student submission (Teacher only)
@submissions_bp.route("/teacher/<int:submission_id>", methods=["GET"])
@role_required("teacher")
def teacher_submission_detail(submission_id):

    submission = db.session.query(Submission).join(
        Question, Submission.question_id == Question.id
    ).join(
        Assignment, Question.assignment_id == Assignment.id
    ).filter(
        Submission.id == submission_id,
        Assignment.teacher_id == session["user_id"]
    ).first()

    if not submission:
        return jsonify(error="Submission not found"), 404

    try:
        test_results = json.loads(submission.test_results or "[]")
    except (TypeError, ValueError):
        test_results = []

    feedback_records = Feedback.query.filter_by(
        submission_id=submission.id
    ).order_by(
        Feedback.created_at.desc()
    ).all()

    return jsonify(
        submission={
            "id": submission.id,
            "student_name": submission.student.name,
            "student_email": submission.student.email,
            "assignment_title": submission.question.assignment.title,
            "question_title": submission.question.title,
            "question_description": submission.question.description,
            "source_code": submission.source_code,
            "programming_language": submission.programming_language,
            "status": submission.status,
            "score": submission.score,
            "maximum_marks": submission.question.marks,
            "submitted_at": (
                submission.submitted_at.isoformat()
                if submission.submitted_at else None
            ),
            "test_results": test_results,
            "feedback": [
                {
                    "feedback_text": item.feedback_text,
                    "suggestions": item.suggestions,
                    "created_at": (
                        item.created_at.isoformat()
                        if item.created_at else None
                    )
                }
                for item in feedback_records
            ]
        }
    ), 200