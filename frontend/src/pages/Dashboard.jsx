
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = 'https://cvpl-backend.onrender.com'

function Dashboard() {
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [assignmentResponse, submissionResponse] =
          await Promise.all([
            fetch(`${API_URL}/api/assignments/`, {
              credentials: 'include'
            }),
            fetch(`${API_URL}/api/submissions/history`, {
              credentials: 'include'
            })
          ])

        const assignmentData = await assignmentResponse.json()
        const submissionData = await submissionResponse.json()

        if (!assignmentResponse.ok) {
         throw new Error(
           'Assignments API: ' + (assignmentData.error || 'Failed')
         )
        }

        if (!submissionResponse.ok) {
         throw new Error(
          'Submissions API: ' + (submissionData.error || 'Failed')
         )
       }

       setAssignments(assignmentData.assignments || [])
       setSubmissions(submissionData.submissions || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  const completed = submissions.filter(
    (item) => item.score !== null && item.score !== undefined
  )

  const averageScore = completed.length
    ? (
        completed.reduce((total, item) => total + item.score, 0) /
        completed.length
      ).toFixed(1)
    : '--'

  if (loading) {
    return <div className="dashboard-page">Loading dashboard...</div>
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <h2>Unable to load dashboard</h2>
        <p className="error-message">{error}</p>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <section className="welcome-card">
        <div>
          <span className="welcome-label">STUDENT WORKSPACE</span>
          <h2>Learn. Code. Evaluate.</h2>
          <p>
            Improve your programming skills, complete assignments
            and track your learning progress.
          </p>
          <Link to="/assignments" className="primary-button">
            Explore Assignments
          </Link>
        </div>

        <div className="welcome-icon">{'</>'}</div>
      </section>

      <section className="stats">
        <div className="stat-card">
          <span>Total Assignments</span>
          <h2>{assignments.length}</h2>
        </div>

        <div className="stat-card">
          <span>Total Submissions</span>
          <h2>{submissions.length}</h2>
        </div>

        <div className="stat-card">
          <span>Evaluated Submissions</span>
          <h2>{completed.length}</h2>
        </div>

        <div className="stat-card">
          <span>Average Score</span>
          <h2>{averageScore}</h2>
        </div>
      </section>

      <section className="content-card">
        <div className="section-heading">
          <h2>Recent Assignments</h2>
          <Link to="/assignments">View all</Link>
        </div>

        {assignments.length === 0 ? (
          <p>No assignments available yet.</p>
        ) : (
          assignments.slice(0, 3).map((assignment) => (
            <div className="dashboard-item" key={assignment.id}>
              <div>
                <h3>{assignment.title}</h3>
                <p>{assignment.programming_language}</p>
              </div>
              <Link
                  to={`/assignments/${assignment.id}`}
                  className="primary-button"
                >
                View Assignment
              </Link>
            </div>
          ))
        )}
      </section>

      <section className="content-card">
        <div className="section-heading">
          <h2>Recent Submissions</h2>
        </div>

        {submissions.length === 0 ? (
          <p>You have not submitted any code yet.</p>
        ) : (
          submissions.slice(0, 5).map((submission) => (
            <div className="dashboard-item" key={submission.id}>
              <div>
                <h3>{submission.question_title}</h3>
                <p>
                  {submission.programming_language} ·{' '}
                  {submission.status}
                </p>
              </div>

              <strong>
                {submission.score ?? 'Not evaluated'}
              </strong>
            </div>
          ))
        )}
      </section>
    </div>
  )
}

export default Dashboard
