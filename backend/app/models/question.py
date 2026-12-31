from app.extensions import db


class Question(db.Model):
    __tablename__ = "questions"

    id = db.Column(db.Integer, primary_key=True)

    assignment_id = db.Column(
        db.Integer,
        db.ForeignKey("assignments.id"),
        nullable=False
    )

    title = db.Column(
        db.String(150),
        nullable=False
    )

    description = db.Column(
        db.Text,
        nullable=False
    )

    input_description = db.Column(
        db.Text,
        nullable=True
    )

    output_description = db.Column(
        db.Text,
        nullable=True
    )

    marks = db.Column(
        db.Integer,
        nullable=False,
        default=10
    )

    assignment = db.relationship(
        "Assignment",
        backref="questions"
    )

    def __repr__(self):
        return f"<Question {self.title}>"