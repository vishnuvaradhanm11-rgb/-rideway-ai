import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './components/auth/LoginPage'
import RoleSelector from './components/RoleSelector'
import DriverLayout from './components/driver/DriverLayout'
import PassengerLayout from './components/passenger/PassengerLayout'
import AdminLayout from './components/admin/AdminLayout'
import PassengerLanding from './components/landing/PassengerLanding'
import DriverLanding from './components/landing/DriverLanding'
import AdminLanding from './components/landing/AdminLanding'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Check for existing auth token on mount
  useEffect(() => {
    const token = localStorage.getItem('rideway_token')
    const role = localStorage.getItem('rideway_role')
    const name = localStorage.getItem('rideway_user_name')

    if (token && role) {
      setUser({
        token,
        role,
        name,
      })
    }

    setLoading(false)
  }, [])

  const handleLogin = (userData) => {
    // Store all user data in localStorage
    localStorage.setItem('rideway_token', userData.token)
    localStorage.setItem('rideway_role', userData.role)
    localStorage.setItem('rideway_user_name', userData.name)
    localStorage.setItem('rideway_user_id', userData.user_id)

    // Update state
    setUser({
      token: userData.token,
      role: userData.role,
      name: userData.name,
    })
  }

  const handleLogout = () => {
    // Clear all rideway_ localStorage keys
    localStorage.removeItem('rideway_token')
    localStorage.removeItem('rideway_role')
    localStorage.removeItem('rideway_user_name')
    localStorage.removeItem('rideway_user_id')
    localStorage.removeItem('rideway_driver_name')
    localStorage.removeItem('rideway_passenger_name')

    // Clear user state
    setUser(null)
    
    // Navigate to landing page - this will happen via routing since user is null
    window.location.href = '/'
  }

  // Show loading state
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: '600', color: '#1e293b', marginBottom: '12px' }}>
            Loading...
          </div>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Landing Pages */}
        <Route path="/" element={<PassengerLanding />} />
        <Route path="/passenger-landing" element={<PassengerLanding />} />
        <Route path="/driver-landing" element={<DriverLanding />} />
        <Route path="/admin-landing" element={<AdminLanding />} />

        {/* Auth */}
        <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />

        {/* Protected Portal Routes - Only show if user is authenticated */}
        {user && user.role === 'driver' && (
          <Route path="/driver-portal/*" element={<DriverLayout user={user} onLogout={handleLogout} />} />
        )}
        {user && user.role === 'passenger' && (
          <Route path="/passenger-portal/*" element={<PassengerLayout user={user} onLogout={handleLogout} />} />
        )}
        {user && user.role === 'admin' && (
          <Route path="/admin-portal/*" element={<AdminLayout user={user} onLogout={handleLogout} />} />
        )}

        {/* Fallback - redirect to appropriate page based on auth state */}
        <Route path="*" element={
          user ? (
            <Navigate to={
              user.role === 'driver' ? '/driver-portal' : 
              user.role === 'admin' ? '/admin-portal' : 
              '/passenger-portal'
            } replace />
          ) : (
            <Navigate to="/" replace />
          )
        } />
      </Routes>
    </BrowserRouter>
  )
}

export default App
