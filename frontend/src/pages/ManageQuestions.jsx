import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'

function ManageQuestions() {
  const { assignmentId } = useParams()

  const [questions, setQuestions] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [marks, setMarks] = useState(10)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadQuestions() {
    try {
      const response = await fetch(
        `https://cvpl-backend.onrender.com/api/assignments/${assignmentId}/questions`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load questions')
      }

      setQuestions(data.questions || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadQuestions()
  }, [assignmentId])

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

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
        `https://cvpl-backend.onrender.com/api/assignments/${assignmentId}/questions`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({
            title,
            description,
            marks: Number(marks)
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to create question')
      }

      setMessage('Question created successfully!')
      setTitle('')
      setDescription('')
      setMarks(10)

      await loadQuestions()

    } catch (err) {
      setError(err.message)
    }
  }

  async function handleDeleteQuestion(questionId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this question? Its test cases will also be deleted.'
    )

    if (!confirmed) return

    setMessage('')
    setError('')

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
        `https://cvpl-backend.onrender.com/api/assignments/questions/${questionId}`,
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
        throw new Error(data.error || 'Unable to delete question')
      }

      setMessage('Question deleted successfully!')

      setQuestions(previous =>
        previous.filter(question => question.id !== questionId)
      )

    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="manage-questions-page">
      <h1>Manage Questions</h1>
      <p>Add programming questions to your assignment.</p>

      <form onSubmit={handleSubmit} className="assignment-form">
        <label>Question Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter question title"
          required
        />

        <label>Question Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the programming problem"
          rows="5"
          required
        />

        <label>Marks</label>
        <input
          type="number"
          min="1"
          max="100"
          value={marks}
          onChange={(e) => setMarks(e.target.value)}
          required
        />

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        <button type="submit">Add Question</button>
      </form>

      <section className="questions-list">
        <h2>Existing Questions</h2>

        {questions.length === 0 ? (
          <p>No questions added yet.</p>
        ) : (
          questions.map((question) => (
            <div className="teacher-card" key={question.id}>
              <h3>{question.title}</h3>
              <p>{question.description}</p>
              <p>Marks: {question.marks}</p>
              <Link to={`/teacher/questions/${question.id}/test-cases`}>
                Manage Test Cases
              </Link>

        <button
          type="button"
          className="primary-button"
          onClick={() => handleDeleteQuestion(question.id)}
          style={{ backgroundColor: '#dc2626', marginLeft: '10px' }}
        >
         Delete Question
        </button>
            </div>
          ))
        )}
      </section>
    </div>
  )
}

export default ManageQuestions