import hmac
import re

from flask import Blueprint, request, jsonify, session, current_app
from flask_wtf.csrf import generate_csrf
from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)
from app.extensions import db
from app.models import User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

def is_valid_email(email):
    pattern = r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$"
    return re.match(pattern, email) is not None

# Generate CSRF token for secure requests
@auth_bp.route("/csrf", methods=["GET"])
def get_csrf_token():
    return jsonify(csrf_token=generate_csrf())



@auth_bp.route("/register", methods=["POST"])
def register():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "")
    email = data.get("email", "")
    password = data.get("password", "")
    role = data.get("role", "student")
    invitation_code = data.get("invitation_code", "")

    if not all(
        isinstance(value, str)
        for value in [name, email, password, role, invitation_code]
    ):
        return jsonify(error="All fields must contain text"), 400

    name = name.strip()
    email = email.strip().lower()
    role = role.strip().lower()

    if not name or not email or not password:
        return jsonify(error="All fields are required"), 400

    if not is_valid_email(email):
        return jsonify(error="Invalid email format"), 400

    if len(password) < 8:
        return jsonify(
            error="Password must contain at least 8 characters"
        ), 400

    if len(password) > 128:
        return jsonify(
            error="Password must not exceed 128 characters"
        ), 400

    if role not in ["student", "teacher"]:
        return jsonify(error="Invalid registration role"), 400

    if role == "teacher":
        configured_code = current_app.config.get(
            "TEACHER_INVITATION_CODE", ""
        )

        if not configured_code:
            return jsonify(
                error="Teacher registration is not configured"
            ), 503

        if not hmac.compare_digest(
            invitation_code,
            configured_code
        ):
            return jsonify(
                error="Invalid teacher invitation code"
            ), 403

    if User.query.filter_by(email=email).first():
        return jsonify(error="Email already registered"), 409

    user = User(
        name=name,
        email=email,
        password_hash=generate_password_hash(password),
        role=role
    )

    db.session.add(user)
    db.session.commit()

    return jsonify(
        message=f"{role.capitalize()} registered successfully",
        user_id=user.id
    ), 201

# Login for students and teachers
@auth_bp.route("/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "")
    password = data.get("password", "")

    if not isinstance(email, str) or not isinstance(password, str):
        return jsonify(error="Email and password must be text"), 400

    email = email.strip().lower()

    if not email or not password:
        return jsonify(error="Email and password are required"), 400

    if not is_valid_email(email):
        return jsonify(error="Invalid email format"), 400

    
    user = User.query.filter_by(email=email).first()

    if not user or not check_password_hash(
        user.password_hash, password
    ):
        return jsonify(error="Invalid email or password"), 401

    session.clear()
    session["user_id"] = user.id
    session["role"] = user.role

    return jsonify(
        message="Login successful",
        user={
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    ), 200


# Logout
@auth_bp.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify(message="Logout successful"), 200

# Get currently logged-in user
@auth_bp.route("/me", methods=["GET"])
def get_current_user():

    user_id = session.get("user_id")

    if not user_id:
        return jsonify(error="Not logged in"), 401

    user = db.session.get(User, user_id)

    if not user:
        session.clear()
        return jsonify(error="User not found"), 401

    return jsonify(
        user={
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    ), 200