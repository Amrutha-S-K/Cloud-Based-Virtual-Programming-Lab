from datetime import datetime, timezone

from app.extensions import db


class TestCase(db.Model):
    __test__ = False

    __tablename__ = "test_cases"

    id = db.Column(db.Integer, primary_key=True)

    question_id = db.Column(
        db.Integer,
        db.ForeignKey("questions.id"),
        nullable=False
    )

    version = db.Column(
        db.Integer,
        nullable=False,
        default=1
    )

    input_data = db.Column(
        db.Text,
        nullable=True
    )

    expected_output = db.Column(
        db.Text,
        nullable=False
    )

    is_hidden = db.Column(
        db.Boolean,
        nullable=False,
        default=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    question = db.relationship(
        "Question",
        backref="test_cases"
    )

    def __repr__(self):
        return f"<TestCase {self.id} - Version {self.version}>"