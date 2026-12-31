
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(event) {
    event.preventDefault()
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
        'https://cvpl-backend.onrender.com/api/auth/login',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': csrfData.csrf_token
          },
          body: JSON.stringify({ email, password })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      if (data.user.role === 'teacher') {
        navigate('/teacher')
      } else {
        navigate('/assignments')
      }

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

            <h1>Code. Learn.<br />Grow.</h1>

            <p>
              Your interactive programming workspace.
              Practice coding, solve assignments and
              improve your programming skills.
            </p>

            <div className="code-decoration">
              <p><span>01</span> &nbsp; function learn() {'{'}</p>
              <p><span>02</span> &nbsp;&nbsp;&nbsp; practiceCoding();</p>
              <p><span>03</span> &nbsp;&nbsp;&nbsp; improveSkills();</p>
              <p><span>04</span> &nbsp; {'}'}</p>
            </div>
          </div>

          <p className="banner-footer">
            Learn programming, one line at a time.
          </p>
        </section>

        <section className="login-form-section">

          <form className="login-card" onSubmit={handleLogin}>

            <div className="mobile-brand">
              <div className="brand-icon">&lt;/&gt;</div>
              <h2>CodeLab</h2>
            </div>

            <span className="form-tag">WELCOME BACK</span>

            <h1>Sign in to your account</h1>

            <p className="login-subtitle">
              Enter your details to access your workspace.
            </p>

            <label htmlFor="login-email">Email Address</label>

            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
              required
            />

            <div className="password-heading">
              <label htmlFor="login-password">Password</label>
            </div>

            <div className="password-input-wrapper">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="show-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {error && (
              <p className="login-error">{error}</p>
            )}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>

            <p className="login-bottom-text">
              New student or teacher? <Link to="/register">Create an account</Link>
           </p>

            <div className="login-divider">
              <span>SECURE PROGRAMMING WORKSPACE</span>
            </div>

            <p className="login-bottom-text">
              Access your assignments, code editor and
              performance dashboard.
            </p>

          </form>
        </section>

      </div>
    </div>
  )
}

export default Login
