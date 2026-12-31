import { useState } from 'react'

function CreateAssignment() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState('Python')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()

    setMessage('')
    setError('')
    setLoading(true)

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
        'https://cvpl-backend.onrender.com/api/assignments/',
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
            programming_language: language
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to create assignment')
      }

      setMessage('Assignment created successfully!')
      setTitle('')
      setDescription('')
      setLanguage('Python')

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="create-assignment-page">
      <h1>Create Assignment</h1>
      <p>Create a programming assignment for your students.</p>

      <form onSubmit={handleSubmit} className="assignment-form">

        <label>Assignment Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter assignment title"
          required
        />

        <label>Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter assignment description"
          rows="5"
          required
        />

        <label>Programming Language</label>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="Python">Python</option>
          <option value="Java">Java</option>
          <option value="C">C</option>
          <option value="C++">C++</option>
        </select>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Assignment'}
        </button>

      </form>
    </div>
  )
}

export default CreateAssignment