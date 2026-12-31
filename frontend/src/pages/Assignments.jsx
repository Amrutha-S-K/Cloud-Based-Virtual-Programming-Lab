
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = 'https://cvpl-backend.onrender.com'

function Assignments() {
  const [assignments, setAssignments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function fetchAssignments() {
      try {
        const response = await fetch(
          `${API_URL}/api/assignments/`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load assignments')
        }

        setAssignments(data.assignments || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchAssignments()
  }, [])

  return (
    <div className="assignments-page">
      <div className="page-heading">
        <div>
          <span className="welcome-label">LEARNING WORKSPACE</span>
          <h2>My Assignments</h2>
          <p>Explore your programming tasks and improve your coding skills.</p>
        </div>

        <div className="assignment-count">
          <span>Total Assignments</span>
          <strong>{assignments.length}</strong>
        </div>
      </div>

      {loading && (
        <div className="content-card">
          <p>Loading your assignments...</p>
        </div>
      )}

      {error && (
        <div className="content-card">
          <p className="error-message">{error}</p>
        </div>
      )}

      {!loading && !error && assignments.length === 0 && (
        <div className="content-card empty-state">
          <h3>No assignments available</h3>
          <p>Your teacher has not published any assignments yet.</p>
        </div>
      )}

      {!loading && !error && assignments.length > 0 && (
        <div className="assignment-grid">
          {assignments.map((assignment) => (
            <article className="assignment-card" key={assignment.id}>
              <div className="assignment-card-top">
                <span className="language-label">
                  {assignment.programming_language}
                </span>
                <span className="status-label">Available</span>
              </div>

              <div className="assignment-symbol">{'</>'}</div>

              <h3>{assignment.title}</h3>

              <p className="assignment-description">
                {assignment.description}
              </p>

              <div className="assignment-meta">
                <span>Programming Language</span>
                <strong>{assignment.programming_language}</strong>
              </div>

              <div className="assignment-meta">
                <span>Due Date</span>
                <strong>
                  {assignment.due_date
                    ? new Date(assignment.due_date).toLocaleDateString()
                    : 'Not specified'}
                </strong>
              </div>

              <Link
                to={`/assignments/${assignment.id}`}
                className="primary-button assignment-button"
              >
                Open Assignment →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export default Assignments
