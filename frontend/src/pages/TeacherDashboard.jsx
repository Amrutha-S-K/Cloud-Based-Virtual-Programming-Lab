
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function TeacherDashboard() {
  const [assignments, setAssignments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadDashboard() {
      try {
        const requests = await Promise.all([
          fetch('https://cvpl-backend.onrender.com/api/dashboard/teacher', {
            credentials: 'include'
          }),
          fetch('https://cvpl-backend.onrender.com/api/assignments/teacher', {
            credentials: 'include'
          }),
          fetch('https://cvpl-backend.onrender.com/api/dashboard/teacher/submissions', {
            credentials: 'include'
          })
        ])

        const [dashboardData, assignmentData, submissionData] =
          await Promise.all(requests.map(response => response.json()))

        for (const response of requests) {
          if (!response.ok) {
            throw new Error('Unable to load teacher dashboard data')
          }
        }

        setMessage(dashboardData.message)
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

  async function handleDeleteAssignment(assignmentId) {
  const confirmed = window.confirm(
    'Are you sure you want to delete this assignment? This action cannot be undone.'
  )

  if (!confirmed) return

  try {
    const csrfResponse = await fetch(
      'https://cvpl-backend.onrender.com/api/auth/csrf',
      { credentials: 'include' }
    )

    const csrfData = await csrfResponse.json()

    if (!csrfResponse.ok) {
      throw new Error('Unable to get security token')
    }

    const response = await fetch(
      `https://cvpl-backend.onrender.com/api/assignments/${assignmentId}`,
      {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'X-CSRFToken': csrfData.csrf_token
        }
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to delete assignment')
    }

    setAssignments(previous =>
      previous.filter(item => item.id !== assignmentId)
    )

    alert('Assignment deleted successfully!')

  } catch (err) {
    alert(err.message)
  }
}

  const evaluated = submissions.filter(
    item => item.status === 'evaluated'
  )

  const averageScore = evaluated.length
    ? (
        evaluated.reduce(
          (total, item) => total + (item.score || 0),
          0
        ) / evaluated.length
      ).toFixed(1)
    : '0'

  return (
    <div className="teacher-dashboard">

      <header className="teacher-header">
        <div>
          <h1>Teacher Dashboard</h1>
          <p>Manage your programming assignments and students.</p>
        </div>
        <span className="teacher-badge">Teacher</span>
      </header>

      {message && <p>{message}</p>}
      {error && <p className="error-message">{error}</p>}

      <section className="teacher-welcome">
        <h2>Welcome to CodeLab!</h2>
        <p>
          Create programming assignments, add questions,
          manage test cases and monitor student submissions.
        </p>
      </section>

      <div className="teacher-actions">
        <Link to="/teacher/create-assignment" className="primary-button">
          + Create Assignment
        </Link>
      </div>

      <section className="teacher-stats">
        <div className="teacher-card">
          <h3>Total Assignments</h3>
          <p>{assignments.length}</p>
        </div>

        <div className="teacher-card">
          <h3>Total Submissions</h3>
          <p>{submissions.length}</p>
        </div>

        <div className="teacher-card">
          <h3>Evaluated Submissions</h3>
          <p>{evaluated.length}</p>
        </div>

        <div className="teacher-card">
          <h3>Average Score</h3>
          <p>{averageScore}</p>
        </div>
      </section>

      <section className="questions-list">
        <h2>My Assignments</h2>

        {loading ? (
          <p>Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p>No assignments created yet.</p>
        ) : (
          assignments.map(assignment => (
            <div className="teacher-card" key={assignment.id}>
              <h3>{assignment.title}</h3>
              <p>{assignment.description}</p>
              <p>Language: {assignment.programming_language}</p>

              <Link
                to={`/teacher/assignments/${assignment.id}/questions`}
              >
                Manage Questions →
              </Link>
              <button
                className="primary-button"
                onClick={() => handleDeleteAssignment(assignment.id)}
                style={{ backgroundColor: '#dc2626', marginLeft: '10px' }}
              >
               Delete Assignment
              </button>

              
            </div>
          ))
        )}
      </section>

      <section className="questions-list">
        <h2>Student Submissions</h2>

        {loading ? (
          <p>Loading submissions...</p>
        ) : submissions.length === 0 ? (
          <p>No student submissions yet.</p>
        ) : (
          <div className="submissions-table-wrapper">
            <table className="submissions-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Question</th>
                  <th>Assignment</th>
                  <th>Status</th>
                  <th>Marks</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
  {submissions.map(submission => (
    <tr key={submission.submission_id}>
      <td>
        <strong>{submission.student_name}</strong>
        <br />
        {submission.student_email}
      </td>

      <td>{submission.question_title}</td>

      <td>{submission.assignment_title}</td>

      <td>{submission.status}</td>

      <td>
        {submission.score ?? '--'} / {submission.maximum_marks}
      </td>

      <td>
        <Link to={`/teacher/submissions/${submission.submission_id}`}>
          View Details
        </Link>
      </td>
    </tr>
  ))}
</tbody>
</table>
</div>
)}
</section>
    </div>
  )
}

export default TeacherDashboard
