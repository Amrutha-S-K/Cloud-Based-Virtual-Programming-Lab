import { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Link, useParams } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'

const API_URL = 'https://cvpl-backend.onrender.com'

function QuestionDetails() {
  const { assignmentId, questionId } = useParams()

  const [question, setQuestion] = useState(null)
  const [testCases, setTestCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [code, setCode] = useState(
  'a, b = map(int, input().split())\nprint(a + b)'
)

const [language, setLanguage] = useState('python')

const [output, setOutput] = useState('')
const [evaluation, setEvaluation] = useState(null)
const [aiFeedback, setAiFeedback] = useState('')
const [isGeneratingFeedback, setIsGeneratingFeedback] = useState(false)
const [feedbackError, setFeedbackError] = useState('')
const [isRunning, setIsRunning] = useState(false)


  useEffect(() => {
    async function loadQuestion() {
      try {
        const [questionResponse, testCaseResponse] = await Promise.all([
          fetch(
            `${API_URL}/api/assignments/${assignmentId}/questions`,
            { credentials: 'include' }
          ),
          fetch(
            `${API_URL}/api/assignments/questions/${questionId}/test-cases`,
            { credentials: 'include' }
          )
        ])

        const questionData = await questionResponse.json()
        const testCaseData = await testCaseResponse.json()

        if (!questionResponse.ok) {
          throw new Error(questionData.error || 'Unable to load question')
        }

        if (!testCaseResponse.ok) {
          throw new Error(testCaseData.error || 'Unable to load test cases')
        }

        const selectedQuestion = (questionData.questions || []).find(
          (item) => String(item.id) === String(questionId)
        )

        if (!selectedQuestion) {
          throw new Error('Question not found')
        }

        setQuestion(selectedQuestion)
        setTestCases(testCaseData.test_cases || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadQuestion()
  }, [assignmentId, questionId])

 
  async function runCode() {
    setIsRunning(true)
    setOutput('Running your code...')

    try {
      // Get a fresh CSRF token
      const csrfResponse = await fetch(
        `${API_URL}/api/auth/csrf`,
        { credentials: 'include' }
      )

      const csrfData = await csrfResponse.json()

      if (!csrfResponse.ok) {
        throw new Error('Unable to obtain security token')
      }

      // Send code to Flask backend
      const response = await fetch(
        `${API_URL}/api/submissions/run`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({
            source_code: code,
            programming_language: 'Python',
            stdin: testCases[0]?.input_data || ''
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Code execution failed')
      }

      const result = [
        `Status: ${data.status}`,
        data.stdout ? `Output:\n${data.stdout}` : '',
        data.stderr ? `Error:\n${data.stderr}` : '',
        data.compile_output ? `Compilation:\n${data.compile_output}` : '',
        data.message ? `Message: ${data.message}` : ''
      ].filter(Boolean).join('\n\n')

      setOutput(result || 'Execution completed without output.')

    } catch (err) {
      setOutput(`Execution Error: ${err.message}`)
    } finally {
      setIsRunning(false)
    }
  }

    async function submitCode() {
    setIsRunning(true)
    setOutput('Evaluating your code...')

    try {
      const csrfResponse = await fetch(
        `${API_URL}/api/auth/csrf`,
        { credentials: 'include' }
      )

      const csrfData = await csrfResponse.json()

      if (!csrfResponse.ok) {
        throw new Error('Unable to obtain security token')
      }

      const response = await fetch(
        `${API_URL}/api/submissions/evaluate`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({
            question_id: Number(questionId),
            source_code: code,
            programming_language: 'Python'
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Evaluation failed')
      }

      setEvaluation(data)

      const testDetails = data.tests.map((test) => {
        return `Test ${test.test_case}: ${test.verdict.toUpperCase()}`
      }).join('\n')

      setOutput(
        `Evaluation Completed\n\n` +
        `Passed: ${data.passed}/${data.total}\n` +
        `Percentage: ${data.percentage}%\n` +
        `Marks: ${data.earned_marks}/${data.maximum_marks}\n\n` +
        testDetails
      )

    } catch (err) {
      setOutput(`Evaluation Error: ${err.message}`)
    } finally {
      setIsRunning(false)
    }
  }

  async function getAIFeedback() {
  setIsGeneratingFeedback(true)
  setFeedbackError('')
  setAiFeedback('')

  try {
    const csrfResponse = await fetch(
      `${API_URL}/api/auth/csrf`,
      { credentials: 'include' }
    )

    const csrfData = await csrfResponse.json()

    if (!csrfResponse.ok) {
      throw new Error('Unable to obtain security token')
    }

    const response = await fetch(
      `${API_URL}/api/submissions/feedback`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': csrfData.csrf_token
        },
        body: JSON.stringify({
          submission_id: evaluation.submission_id
        })
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Unable to generate feedback')
    }

    setAiFeedback(data.feedback)

  } catch (err) {
    setFeedbackError(err.message)
  } finally {
    setIsGeneratingFeedback(false)
  }
}


  if (loading) {
    return <div className="details-page">Loading question...</div>
  }

  if (error) {
    return (
      <div className="details-page">
        <Link to={`/assignments/${assignmentId}`} className="back-button">
          ← Back to Assignment
        </Link>
        <div className="content-card">
          <p className="error-message">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="details-page">
      <Link to={`/assignments/${assignmentId}`} className="back-button">
        ← Back to Assignment
      </Link>

      <section className="content-card">
        <h2>{question.title}</h2>
        <p>{question.description}</p>

        <p><strong>Maximum Marks:</strong> {question.marks}</p>

        {question.input_description && (
          <div>
            <h3>Input Format</h3>
            <p>{question.input_description}</p>
          </div>
        )}

        {question.output_description && (
          <div>
            <h3>Output Format</h3>
            <p>{question.output_description}</p>
          </div>
        )}
      </section>

      <section className="content-card">
        <h2>Sample Test Cases</h2>

        {testCases.length === 0 ? (
          <p>No visible test cases have been added yet.</p>
        ) : (
          testCases.map((testCase, index) => (
            <div className="question-info" key={testCase.id}>
              <strong>Test Case {index + 1}</strong>
              <p>Input: {testCase.input_data || '(No input)'}</p>
              <p>Expected Output: {testCase.expected_output}</p>
            </div>
          ))
        )}
            </section>

        <section id="editor" className="content-card editor-section">
        <div className="editor-heading">
          <div>
            <h2>Code Editor</h2>
            <p>Write your solution below.</p>
          </div>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="python">Python</option>
          </select>
        </div>

        <Editor
          height="400px"
          language={language}
          theme="vs-dark"
          value={code}
          onChange={(value) => setCode(value || '')}
          options={{
            fontSize: 15,
            minimap: { enabled: false },
            automaticLayout: true,
            scrollBeyondLastLine: false
          }}
        />
       </section>

             <div className="editor-actions">
        <button
            className="secondary-button"
            onClick={runCode}
            disabled={isRunning}
        >
         {isRunning ? 'Running...' : 'Run Code'}
        </button>

        <button
             className="primary-button"
             onClick={submitCode}
             disabled={isRunning}
             >
            {isRunning ? 'Evaluating...' : 'Submit Code'}
        </button>
      </div>

      {evaluation && (
    <section id="submissions" className="content-card evaluation-section">
    <h2>Evaluation Results</h2>

    <div className="evaluation-summary">
      <div>
        <h3>{evaluation.percentage}%</h3>
        <p>Score</p>
      </div>

      <div>
        <h3>
          {evaluation.earned_marks}/{evaluation.maximum_marks}
        </h3>
        <p>Marks Obtained</p>
      </div>

      <div>
        <h3>
          {evaluation.passed}/{evaluation.total}
        </h3>
        <p>Tests Passed</p>
      </div>
    </div>

    <h3>Test Case Results</h3>

    {evaluation.tests.map((test) => (
      <div className="question-info" key={test.test_case}>
        <strong>Test Case {test.test_case}</strong>
        <span className={
           test.verdict.toLowerCase() === 'accepted'
           ? 'test-accepted'
           : 'test-failed'
          }>
          {test.verdict.toUpperCase()}
        </span>
      </div>
    ))}

    <button
      className="primary-button"
      onClick={getAIFeedback}
      disabled={isGeneratingFeedback}
    >
      {isGeneratingFeedback ? 'Generating Feedback...' : 'Get AI Feedback'}
    </button>
  </section>
)}

{aiFeedback && (
  <section id="feedback" className="content-card">
    <h2>AI-Powered Feedback</h2>
    <div className="ai-feedback-content">
      <ReactMarkdown>{aiFeedback}</ReactMarkdown>
    </div>
  </section>
)}

{feedbackError && (
  <div className="error-message">
    {feedbackError}
  </div>
)}

             <section className="content-card output-section">
        <div className="editor-heading">
          <h2>Program Output</h2>
          <span className="status-label">Ready</span>
        </div>

        <div className="output-box">
          {output || 'Your program output will appear here.'}
        </div>
      </section>

    </div>
  )
}

export default QuestionDetails
