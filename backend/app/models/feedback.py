from datetime import datetime, timezone

from app.extensions import db


class Feedback(db.Model):
    __tablename__ = "feedback"

    id = db.Column(db.Integer, primary_key=True)

    submission_id = db.Column(
        db.Integer,
        db.ForeignKey("submissions.id"),
        nullable=False
    )

    feedback_text = db.Column(
        db.Text,
        nullable=False
    )

    suggestions = db.Column(
        db.Text,
        nullable=True
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    submission = db.relationship(
        "Submission",
        backref="feedback"
    )

    def __repr__(self):
        return f"<Feedback {self.id}>"