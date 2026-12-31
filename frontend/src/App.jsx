
import { useEffect, useState } from 'react'
import {
  NavLink,
  Routes,
  Route,
  Navigate,
  Outlet,
  useNavigate
} from 'react-router-dom'

import Dashboard from './pages/Dashboard'
import Assignments from './pages/Assignments'
import Login from './pages/Login'
import './App.css'
import AssignmentDetails from './pages/AssignmentDetails'
import QuestionDetails from './pages/QuestionDetails'
import TeacherDashboard from './pages/TeacherDashboard'
import CreateAssignment from './pages/CreateAssignment'
import ManageQuestions from './pages/ManageQuestions'
import ManageTestCases from './pages/ManageTestCases'
import TeacherSubmissionDetails from './pages/TeacherSubmissionDetails'
import ProtectedRoute from './components/ProtectedRoute'
import Register from './pages/Register'


function LogoutButton() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setLoading(true)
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
        'https://cvpl-backend.onrender.com/api/auth/logout',
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'X-CSRFToken': csrfData.csrf_token
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Logout failed')
      }

      navigate('/login', { replace: true })

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <button
        className="logout-button"
        onClick={handleLogout}
        disabled={loading}
      >
        {loading ? 'Logging out...' : 'Logout'}
      </button>

      {error && <p className="error-message">{error}</p>}
    </div>
  )
}


function StudentLayout() {
  const [activeSection, setActiveSection] = useState(
    window.location.hash.replace('#', '')
  )

  useEffect(() => {
    const updateSection = () => {
      setActiveSection(window.location.hash.replace('#', ''))
    }

    window.addEventListener('hashchange', updateSection)

    return () => {
      window.removeEventListener('hashchange', updateSection)
    }
  }, [])

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>CodeLab</h2>
        <p className="sidebar-subtitle">Virtual Programming Lab</p>

        
      <nav>
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/assignments" end>Assignments</NavLink>
        <a href="#editor" className={activeSection === 'editor' ? 'active' : ''}>
  Code Editor
</a>

<a href="#submissions" className={activeSection === 'submissions' ? 'active' : ''}>
  My Submissions
</a>

<a href="#feedback" className={activeSection === 'feedback' ? 'active' : ''}>
  AI Feedback
</a>
      </nav>

        <div className="sidebar-bottom">
          <p>Student Workspace</p>
          <LogoutButton />
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>Virtual Programming Lab</h1>
            <p>Welcome to your programming workspace.</p>
          </div>
          <div className="profile">Student</div>
        </header>

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assignments" element={<Assignments />} />
          <Route
            path="/assignments/:assignmentId"
            element={<AssignmentDetails />}
          />
          <Route
            path="/assignments/:assignmentId/questions/:questionId"
            element={<QuestionDetails />}
          />
        </Routes>
      </main>
    </div>
  )
}


function TeacherLayout() {
  return (
    <div className="teacher-app">
      <header className="teacher-global-header">
        <div>
          <h2>CodeLab</h2>
          <span>Teacher Workspace</span>
        </div>
        <LogoutButton />
      </header>

      <Outlet />
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
  path="/teacher"
  element={
    <ProtectedRoute allowedRole="teacher">
      <TeacherLayout />
    </ProtectedRoute>
  }
>
        <Route index element={<TeacherDashboard />} />

        <Route
          path="create-assignment"
          element={<CreateAssignment />}
        />

        <Route
          path="assignments/:assignmentId/questions"
          element={<ManageQuestions />}
        />

        <Route
          path="questions/:questionId/test-cases"
          element={<ManageTestCases />}
        />

        <Route
          path="submissions/:submissionId"
          element={<TeacherSubmissionDetails />}
        />
      </Route>

      <Route
  path="/*"
  element={
    <ProtectedRoute allowedRole="student">
      <StudentLayout />
    </ProtectedRoute>
  }
/>
    </Routes>
  )
}

export default App