from functools import wraps
from flask import session, jsonify


def login_required(view_function):
    @wraps(view_function)
    def wrapped_view(*args, **kwargs):

        if "user_id" not in session:
            return jsonify(error="Authentication required"), 401

        return view_function(*args, **kwargs)

    return wrapped_view


def role_required(required_role):
    def decorator(view_function):
        @wraps(view_function)
        def wrapped_view(*args, **kwargs):

            if "user_id" not in session:
                return jsonify(error="Authentication required"), 401

            if session.get("role") != required_role:
                return jsonify(error="Access forbidden"), 403

            return view_function(*args, **kwargs)

        return wrapped_view

    return decorator