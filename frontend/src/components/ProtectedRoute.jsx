import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'

function ProtectedRoute({ allowedRole, children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkUser() {
      try {
        const response = await fetch(
          'https://cvpl-backend.onrender.com/api/auth/me',
          { credentials: 'include' }
        )

        const data = await response.json()

        if (response.ok) {
          setUser(data.user)
        } else {
          setUser(null)
        }
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    checkUser()
  }, [])

  if (loading) {
    return <p>Checking login...</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === 'teacher' ? '/teacher' : '/'}
        replace
      />
    )
  }

  return children
}

export default ProtectedRoute