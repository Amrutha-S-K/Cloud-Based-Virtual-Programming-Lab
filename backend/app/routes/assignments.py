
from flask import Blueprint, request, jsonify, session

from app.extensions import db
from app.models import Assignment, Question, TestCase, Submission
from app.routes.decorators import role_required, login_required

assignments_bp = Blueprint(
    "assignments",
    __name__,
    url_prefix="/api/assignments"
)


# Create assignment (Teacher only)
@assignments_bp.route("/", methods=["POST"])
@role_required("teacher")
def create_assignment():

    data = request.get_json(silent=True) or {}

    title = data.get("title", "")
    description = data.get("description", "")
    programming_language = data.get(
        "programming_language", "Python"
    )

    if not isinstance(title, str) or not isinstance(description, str) or not isinstance(programming_language, str):
        return jsonify(error="All fields must contain text"), 400

    title = title.strip()
    description = description.strip()
    programming_language = programming_language.strip()

    if not title or not description or not programming_language:
        return jsonify(error="All fields are required"), 400

    if len(title) > 150:
        return jsonify(error="Title must not exceed 150 characters"), 400

    if len(programming_language) > 30:
        return jsonify(error="Programming language must not exceed 30 characters"), 400

    assignment = Assignment(
        title=title,
        description=description,
        programming_language=programming_language,
        teacher_id=session["user_id"]
    )

    db.session.add(assignment)
    db.session.commit()

    return jsonify(
        message="Assignment created successfully",
        assignment={
            "id": assignment.id,
            "title": assignment.title,
            "description": assignment.description,
            "programming_language": assignment.programming_language
        }
    ), 201

# View teacher's own assignments
@assignments_bp.route("/teacher", methods=["GET"])
@role_required("teacher")
def get_teacher_assignments():

    assignments = Assignment.query.filter_by(
        teacher_id=session["user_id"]
    ).order_by(Assignment.created_at.desc()).all()

    assignment_list = []

    for assignment in assignments:
        assignment_list.append({
            "id": assignment.id,
            "title": assignment.title,
            "description": assignment.description,
            "programming_language": assignment.programming_language,
            "created_at": assignment.created_at.isoformat()
        })

    return jsonify(assignments=assignment_list), 200

# Delete assignment (Teacher only)
@assignments_bp.route("/<int:assignment_id>", methods=["DELETE"])
@role_required("teacher")
def delete_assignment(assignment_id):

    assignment = db.session.get(Assignment, assignment_id)

    if not assignment:
        return jsonify(error="Assignment not found"), 404

    if assignment.teacher_id != session["user_id"]:
        return jsonify(error="Access forbidden"), 403

    questions = Question.query.filter_by(
        assignment_id=assignment_id
    ).all()

    # Prevent deletion if student submissions exist
    for question in questions:
        submission = Submission.query.filter_by(
            question_id=question.id
        ).first()

        if submission:
            return jsonify(
                error="Cannot delete an assignment that has student submissions"
            ), 409

    # Delete related test cases and questions
    for question in questions:
        TestCase.query.filter_by(
            question_id=question.id
        ).delete(synchronize_session=False)

        db.session.delete(question)

    # Delete assignment
    db.session.delete(assignment)
    db.session.commit()

    return jsonify(
        message="Assignment and related records deleted successfully"
    ), 200

# View all assignments (Student only)
@assignments_bp.route("/", methods=["GET"])
@role_required("student")
def get_assignments():

    assignments = Assignment.query.order_by(
        Assignment.created_at.desc()
    ).all()

    assignment_list = []

    for assignment in assignments:
        assignment_list.append({
            "id": assignment.id,
            "title": assignment.title,
            "description": assignment.description,
            "programming_language": assignment.programming_language,
            "due_date": (
                assignment.due_date.isoformat()
                if assignment.due_date else None
            ),
            "created_at": assignment.created_at.isoformat()
        })

    return jsonify(assignments=assignment_list), 200

# View individual assignment details (Student only)
@assignments_bp.route("/<int:assignment_id>", methods=["GET"])
@role_required("student")
def get_assignment_details(assignment_id):

    assignment = db.session.get(Assignment, assignment_id)

    if not assignment:
        return jsonify(error="Assignment not found"), 404

    return jsonify(
        assignment={
            "id": assignment.id,
            "title": assignment.title,
            "description": assignment.description,
            "programming_language": assignment.programming_language,
            "due_date": (
                assignment.due_date.isoformat()
                if assignment.due_date else None
            ),
            "created_at": assignment.created_at.isoformat()
        }
    ), 200

# Create programming question (Teacher only)
@assignments_bp.route(
    "/<int:assignment_id>/questions",
    methods=["POST"]
)
@role_required("teacher")
def create_question(assignment_id):

    assignment = db.session.get(Assignment, assignment_id)

    if not assignment:
        return jsonify(error="Assignment not found"), 404

    if assignment.teacher_id != session["user_id"]:
        return jsonify(error="Access forbidden"), 403

    data = request.get_json(silent=True) or {}

    title = data.get("title", "")
    description = data.get("description", "")
    input_description = data.get("input_description")
    output_description = data.get("output_description")
    marks = data.get("marks", 10)

    if not isinstance(title, str) or not isinstance(description, str):
        return jsonify(error="Title and description must contain text"), 400

    if input_description is not None and not isinstance(input_description, str):
        return jsonify(error="Input description must contain text"), 400

    if output_description is not None and not isinstance(output_description, str):
        return jsonify(error="Output description must contain text"), 400

    if not isinstance(marks, int) or isinstance(marks, bool) or marks <= 0:
        return jsonify(error="Marks must be a positive integer"), 400

    title = title.strip()
    description = description.strip()

    if not title or not description:
        return jsonify(error="Title and description are required"), 400

    question = Question(
        assignment_id=assignment_id,
        title=title,
        description=description,
        input_description=input_description,
        output_description=output_description,
        marks=marks
    )

    db.session.add(question)
    db.session.commit()

    return jsonify(
        message="Question created successfully",
        question={
            "id": question.id,
            "assignment_id": question.assignment_id,
            "title": question.title,
            "description": question.description,
            "input_description": question.input_description,
            "output_description": question.output_description,
            "marks": question.marks
        }
    ), 201


# View questions for an assignment (Teacher and Student)
@assignments_bp.route(
    "/<int:assignment_id>/questions",
    methods=["GET"]
)
@login_required
def get_questions(assignment_id):

    assignment = db.session.get(Assignment, assignment_id)

    if not assignment:
        return jsonify(error="Assignment not found"), 404

    role = session.get("role")

    if role not in ["teacher", "student"]:
        return jsonify(error="Access forbidden"), 403

    if role == "teacher" and assignment.teacher_id != session["user_id"]:
        return jsonify(error="Access forbidden"), 403

    questions = Question.query.filter_by(
        assignment_id=assignment_id
    ).all()

    question_list = []

    for question in questions:
        question_list.append({
            "id": question.id,
            "assignment_id": question.assignment_id,
            "title": question.title,
            "description": question.description,
            "input_description": question.input_description,
            "output_description": question.output_description,
            "marks": question.marks
        })

    return jsonify(questions=question_list), 200

# Delete question (Teacher only)
@assignments_bp.route(
    "/questions/<int:question_id>",
    methods=["DELETE"]
)
@role_required("teacher")
def delete_question(question_id):

    question = db.session.get(Question, question_id)

    if not question:
        return jsonify(error="Question not found"), 404

    assignment = db.session.get(
        Assignment, question.assignment_id
    )

    if not assignment or assignment.teacher_id != session["user_id"]:
        return jsonify(error="Access forbidden"), 403

    # Prevent deletion if student submissions exist
    submission = Submission.query.filter_by(
        question_id=question_id
    ).first()

    if submission:
        return jsonify(
            error="Cannot delete a question that has student submissions"
        ), 409

    # Delete associated test cases
    TestCase.query.filter_by(
        question_id=question_id
    ).delete(synchronize_session=False)

    db.session.delete(question)
    db.session.commit()

    return jsonify(
        message="Question and related test cases deleted successfully"
    ), 200

# Create test case (Teacher only)
@assignments_bp.route(
    "/questions/<int:question_id>/test-cases",
    methods=["POST"]
)
@role_required("teacher")
def create_test_case(question_id):

    question = db.session.get(Question, question_id)

    if not question:
        return jsonify(error="Question not found"), 404

    assignment = db.session.get(Assignment, question.assignment_id)

    if not assignment or assignment.teacher_id != session["user_id"]:
        return jsonify(error="Access forbidden"), 403

    data = request.get_json(silent=True) or {}

    input_data = data.get("input_data", "")
    expected_output = data.get("expected_output", "")
    is_hidden = data.get("is_hidden", False)

    if not isinstance(input_data, str) or not isinstance(expected_output, str):
        return jsonify(error="Input and expected output must contain text"), 400

    if not isinstance(is_hidden, bool):
        return jsonify(error="is_hidden must be true or false"), 400

    if not expected_output.strip():
        return jsonify(error="Expected output is required"), 400

    test_case = TestCase(
        question_id=question_id,
        input_data=input_data,
        expected_output=expected_output.strip(),
        is_hidden=is_hidden
    )

    db.session.add(test_case)
    db.session.commit()

    return jsonify(
        message="Test case created successfully",
        test_case={
            "id": test_case.id,
            "question_id": test_case.question_id,
            "input_data": test_case.input_data,
            "expected_output": test_case.expected_output,
            "is_hidden": test_case.is_hidden,
            "version": test_case.version
        }
    ), 201

# View visible test cases (Student only)
@assignments_bp.route(
    "/questions/<int:question_id>/test-cases",
    methods=["GET"]
)
@login_required
def get_test_cases(question_id):

    question = db.session.get(Question, question_id)

    if not question:
        return jsonify(error="Question not found"), 404

    role = session.get("role")

    if role == "teacher":
        assignment = db.session.get(Assignment, question.assignment_id)

        if not assignment or assignment.teacher_id != session["user_id"]:
            return jsonify(error="Access forbidden"), 403

        test_cases = TestCase.query.filter_by(
            question_id=question_id
        ).all()


    elif role == "student":
        test_cases = TestCase.query.filter_by(
            question_id=question_id,
            is_hidden=False
        ).all()

    else:
        return jsonify(error="Access forbidden"), 403

    test_case_list = []

    for test_case in test_cases:
        test_case_list.append({
            "id": test_case.id,
            "input_data": test_case.input_data,
            "expected_output": test_case.expected_output,
            "is_hidden": test_case.is_hidden
        })

    return jsonify(test_cases=test_case_list), 200