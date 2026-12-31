import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'

function ManageTestCases() {
  const { questionId } = useParams()

  const [testCases, setTestCases] = useState([])
  const [input, setInput] = useState('')
  const [expectedOutput, setExpectedOutput] = useState('')
  const [isHidden, setIsHidden] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadTestCases() {
    try {
      const response = await fetch(
        `https://cvpl-backend.onrender.com/api/assignments/questions/${questionId}/test-cases`,
        { credentials: 'include' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load test cases')
      }

      setTestCases(data.test_cases || [])
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    loadTestCases()
  }, [questionId])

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

      const response = await fetch(
        `https://cvpl-backend.onrender.com/api/assignments/questions/${questionId}/test-cases`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({
            input_data: input,
            expected_output: expectedOutput,
            is_hidden: isHidden
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to add test case')
      }

      setMessage('Test case added successfully!')
      setInput('')
      setExpectedOutput('')
      setIsHidden(false)

      await loadTestCases()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="manage-questions-page">
      <h1>Manage Test Cases</h1>
      <p>Add input and expected output for automatic evaluation.</p>

      <form onSubmit={handleSubmit} className="assignment-form">
        <label>Input Data</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          required
          rows="3"
          placeholder="Example: 5 3"
        />

        <label>Expected Output</label>
        <textarea
          value={expectedOutput}
          onChange={(e) => setExpectedOutput(e.target.value)}
          required
          rows="3"
          placeholder="Example: 8"
        />

        <label>
          <input
            type="checkbox"
            checked={isHidden}
            onChange={(e) => setIsHidden(e.target.checked)}
          />
          Hidden Test Case
        </label>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        <button type="submit">Add Test Case</button>
      </form>

      <section className="questions-list">
        <h2>Existing Test Cases</h2>

        {testCases.length === 0 ? (
          <p>No test cases added yet.</p>
        ) : (
          testCases.map((testCase) => (
            <div className="teacher-card" key={testCase.id}>
              <p>Input: {testCase.input_data}</p>
              <p>Expected Output: {testCase.expected_output}</p>
              <p>{testCase.is_hidden ? 'Hidden' : 'Visible'}</p>
            </div>
          ))
        )}
      </section>

      <Link to="/teacher">Back to Dashboard</Link>
    </div>
  )
}

export default ManageTestCases