from datetime import datetime, timezone

from app.extensions import db


class Assignment(db.Model):
    __tablename__ = "assignments"

    id = db.Column(db.Integer, primary_key=True)

    title = db.Column(
        db.String(150),
        nullable=False
    )

    description = db.Column(
        db.Text,
        nullable=False
    )

    programming_language = db.Column(
        db.String(30),
        nullable=False,
        default="Python"
    )

    due_date = db.Column(
        db.DateTime(timezone=True),
        nullable=True
    )

    teacher_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id"),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    teacher = db.relationship("User", backref="assignments")

    def __repr__(self):
        return f"<Assignment {self.title}>"