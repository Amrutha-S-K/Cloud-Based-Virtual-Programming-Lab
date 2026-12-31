from flask import Flask, jsonify

from .config import Config
from .extensions import csrf, db
from . import models
from .routes.auth import auth_bp
from .routes.dashboard import dashboard_bp
from .routes.assignments import assignments_bp
from .routes.submissions import submissions_bp
from flask_cors import CORS


def create_app(test_config=None):
    app = Flask(__name__)

        # Allow React frontend to communicate with Flask backend
    CORS(
        app,
        supports_credentials=True,
        origins=[
    "http://localhost:5173",
    "https://cloud-based-virtual-programming-lab.vercel.app"
]
    )

    # Load application settings
    app.config.from_object(Config)

    if test_config:
        app.config.update(test_config)

    # Check secret key
    if not app.config.get("SECRET_KEY"):
        raise RuntimeError(
            "SECRET_KEY is missing. Add it to backend/.env"
        )

    # Initialize extensions
    db.init_app(app)
    with app.app_context():
        db.create_all()
    csrf.init_app(app)

    app.register_blueprint(auth_bp)

    app.register_blueprint(dashboard_bp)

    app.register_blueprint(assignments_bp)

    app.register_blueprint(submissions_bp)


    # Health-check endpoint
    @app.get("/api/health")
    def health():
        return jsonify(
            status="ok",
            service="cvpl-backend"
        )

    # Handle unknown routes
    @app.errorhandler(404)
    def not_found(error):
        return jsonify(error="Not found"), 404

    return app