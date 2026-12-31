import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

function TeacherSubmissionDetails() {
  const { submissionId } = useParams()

  const [submission, setSubmission] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadSubmission() {
      try {
        const response = await fetch(
          `https://cvpl-backend.onrender.com/api/submissions/teacher/${submissionId}`,
          { credentials: 'include' }
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load submission')
        }

        setSubmission(data.submission)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadSubmission()
  }, [submissionId])

  if (loading) return <p>Loading submission details...</p>

  if (error) {
    return (
      <div className="submission-detail-page">
        <p className="error-message">{error}</p>
        <Link to="/teacher">Back to Dashboard</Link>
      </div>
    )
  }

  if (!submission) return <p>Submission not found.</p>

  return (
    <div className="submission-detail-page">

      <Link to="/teacher" className="back-link">
        ← Back to Teacher Dashboard
      </Link>

      <header className="submission-detail-header">
        <div>
          <h1>Submission Details</h1>
          <p>{submission.question_title}</p>
        </div>
        <span>{submission.status}</span>
      </header>

      <section className="teacher-card">
        <h2>Student Information</h2>
        <p><strong>Name:</strong> {submission.student_name}</p>
        <p><strong>Email:</strong> {submission.student_email}</p>
        <p><strong>Assignment:</strong> {submission.assignment_title}</p>
        <p><strong>Question:</strong> {submission.question_title}</p>
        <p><strong>Language:</strong> {submission.programming_language}</p>
        <p>
          <strong>Submitted:</strong>{' '}
          {submission.submitted_at
            ? new Date(submission.submitted_at).toLocaleString()
            : 'Not available'}
        </p>
      </section>

      <section className="teacher-card">
        <h2>Evaluation Result</h2>
        <h3>
          {submission.score ?? '--'} / {submission.maximum_marks}
        </h3>
        <p>Status: {submission.status}</p>
      </section>

      <section className="teacher-card">
        <h2>Submitted Source Code</h2>
        <pre className="submitted-code">
          <code>{submission.source_code}</code>
        </pre>
      </section>

      <section className="teacher-card">
        <h2>Test Case Results</h2>

        {(submission.test_results || []).length === 0 ? (
          <p>No saved test-case results available.</p>
        ) : (
          submission.test_results.map((test, index) => (
            <div className="test-result-item" key={index}>
              <div>
                <strong>Test Case {test.test_case || index + 1}</strong>
                <span>
                  {test.hidden ? 'Hidden test case' : 'Visible test case'}
                </span>
              </div>

              <strong>
                {test.verdict || 'Unknown'}
              </strong>

              {!test.hidden && (
                <div className="test-output">
                  {test.output && <p>Output: {test.output}</p>}
                  {test.error && <p>Error: {test.error}</p>}
                </div>
              )}
            </div>
          ))
        )}
      </section>

      <section className="teacher-card">
        <h2>AI Feedback</h2>

        {(submission.feedback || []).length === 0 ? (
          <p>No AI feedback has been saved for this submission yet.</p>
        ) : (
          submission.feedback.map((item, index) => (
            <div className="feedback-item" key={index}>
              <pre className="feedback-text">
                {item.feedback_text}
              </pre>
              {item.suggestions && <p>{item.suggestions}</p>}
            </div>
          ))
        )}
      </section>

    </div>
  )
}

export default TeacherSubmissionDetails