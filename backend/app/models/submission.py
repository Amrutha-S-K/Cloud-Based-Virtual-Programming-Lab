from datetime import datetime, timezone

from app.extensions import db


class Submission(db.Model):
    __tablename__ = "submissions"

    id = db.Column(db.Integer, primary_key=True)

    student_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    question_id = db.Column(
        db.Integer,
        db.ForeignKey("questions.id"),
        nullable=False
    )

    source_code = db.Column(
        db.Text,
        nullable=False
    )

    programming_language = db.Column(
        db.String(30),
        nullable=False,
        default="Python"
    )

    status = db.Column(
        db.String(30),
        nullable=False,
        default="pending"
    )

    score = db.Column(
        db.Float,
        nullable=True
    )

    test_results = db.Column(
        db.Text,
        nullable=True
    )

    submitted_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    student = db.relationship(
        "User",
        backref="submissions"
    )

    question = db.relationship(
        "Question",
        backref="submissions"
    )

    def __repr__(self):
        return f"<Submission {self.id} - {self.status}>"