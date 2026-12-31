
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

const API_URL = 'https://cvpl-backend.onrender.com'

function AssignmentDetails() {
  const { assignmentId } = useParams()

  const [assignment, setAssignment] = useState(null)
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDetails() {
      try {
        const [assignmentResponse, questionResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/assignments/${assignmentId}`, {
              credentials: 'include'
            }),
            fetch(
              `${API_URL}/api/assignments/${assignmentId}/questions`,
              { credentials: 'include' }
            )
          ])

        const assignmentData = await assignmentResponse.json()
        const questionData = await questionResponse.json()

        if (!assignmentResponse.ok) {
          throw new Error(
            assignmentData.error || 'Unable to load assignment'
          )
        }

        if (!questionResponse.ok) {
          throw new Error(
            questionData.error || 'Unable to load questions'
          )
        }

        setAssignment(assignmentData.assignment)
        setQuestions(questionData.questions || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadDetails()
  }, [assignmentId])

  if (loading) {
    return <div className="details-page">Loading assignment details...</div>
  }

  if (error) {
    return (
      <div className="details-page">
        <Link to="/assignments" className="back-button">
          ← Back to Assignments
        </Link>
        <div className="content-card">
          <p className="error-message">{error}</p>
        </div>
      </div>
    )
  }

  if (!assignment) return null

  return (
    <div className="details-page">
      <Link to="/assignments" className="back-button">
        ← Back to Assignments
      </Link>

      <section className="details-banner">
        <span className="welcome-label">ASSIGNMENT DETAILS</span>
        <h2>{assignment.title}</h2>
        <p>{assignment.description}</p>

        <div className="details-information">
          <span>
            Language: <strong>{assignment.programming_language}</strong>
          </span>

          <span>
            Due Date:{' '}
            <strong>
              {assignment.due_date
                ? new Date(assignment.due_date).toLocaleDateString()
                : 'Not specified'}
            </strong>
          </span>
        </div>
      </section>

      <section className="questions-section">
        <div className="section-heading">
          <div>
            <h2>Programming Questions</h2>
            <p>Read each problem and prepare your solution.</p>
          </div>

          <span className="question-count">
            {questions.length} Questions
          </span>
        </div>

        {questions.length === 0 ? (
          <div className="content-card empty-state">
            <h3>No questions available</h3>
            <p>Your teacher has not added questions to this assignment yet.</p>
          </div>
        ) : (
          questions.map((question, index) => (
            <article className="question-card" key={question.id}>
              <div className="question-number">
                Question {index + 1}
              </div>

              <h3>{question.title}</h3>

              <p>{question.description}</p>

              {question.input_description && (
                <div className="question-info">
                  <strong>Input:</strong>
                  <p>{question.input_description}</p>
                </div>
              )}

              {question.output_description && (
                <div className="question-info">
                  <strong>Output:</strong>
                  <p>{question.output_description}</p>
                </div>
              )}

              <div className="question-footer">
                <span>{question.marks} Marks</span>

                <Link
                  to={`/assignments/${assignmentId}/questions/${question.id}`}
                  className="primary-button"
                >
                  Open Question →
                </Link>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}

export default AssignmentDetails
