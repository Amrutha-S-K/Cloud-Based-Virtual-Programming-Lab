
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

function Register() {
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [invitationCode, setInvitationCode] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(event) {
    event.preventDefault()
    setError('')
    setMessage('')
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
        'https://cvpl-backend.onrender.com/api/auth/register',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({
            name,
            email,
            password,
            role,
            invitation_code: invitationCode
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed')
      }

      setMessage('Registration successful! Redirecting to login...')

      setTimeout(() => {
        navigate('/login')
      }, 1500)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">

        <section className="login-banner">
          <div className="login-brand">
            <div className="brand-icon">&lt;/&gt;</div>
            <h2>CodeLab</h2>
          </div>

          <div className="banner-content">
            <span className="banner-tag">VIRTUAL PROGRAMMING LAB</span>
            <h1>Start Your<br />Coding Journey.</h1>
            <p>
              Create your account and start practicing programming.
            </p>
          </div>

          <p className="banner-footer">
            Learn programming, one line at a time.
          </p>
        </section>

        <section className="login-form-section">
          <form className="login-card" onSubmit={handleRegister}>

            <span className="form-tag">CREATE ACCOUNT</span>

            <h1>Registration</h1>

            <p className="login-subtitle">
              Enter your details to create an account.
            </p>

            <label htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
            />

            <label htmlFor="register-email">Email Address</label>
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />

            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a password"
              minLength="8"
              required
            />

            <label htmlFor="register-role">Register As</label>
            <select
              id="register-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value)
                setInvitationCode('')
              }}
              required
            >
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>

            {role === 'teacher' && (
              <>
                <label htmlFor="invitation-code">
                  Teacher Invitation Code
                </label>

                <input
                  id="invitation-code"
                  type="password"
                  value={invitationCode}
                  onChange={(e) => setInvitationCode(e.target.value)}
                  placeholder="Enter teacher invitation code"
                  required
                />
              </>
            )}

            {error && (
              <p className="login-error">{error}</p>
            )}

            {message && (
              <p className="success-message">{message}</p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Register'}
            </button>

            <p className="login-bottom-text">
              Already have an account? <Link to="/login">Sign In</Link>
            </p>

          </form>
        </section>

      </div>
    </div>
  )
}

export default Register
