import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import axios from 'axios'

const LoginPage = ({ onLogin }) => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  
  // Get initial tab and role from URL params
  const initialTab = searchParams.get('tab') || 'login'
  const initialRole = searchParams.get('role') || 'passenger'
  
  const [activeTab, setActiveTab] = useState(initialTab)
  const [loginData, setLoginData] = useState({ email: '', password: '' })
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: initialRole,
  })
  
  // Update register role when URL param changes
  useEffect(() => {
    if (initialRole && initialRole !== registerData.role) {
      setRegisterData(prev => ({ ...prev, role: initialRole }))
    }
  }, [initialRole])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [verificationPending, setVerificationPending] = useState(false)

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000'
  const verificationUrl = 'https://forms.gle/PK5XVcZ1KqeGuVNq5'

  const roles = [
    { key: 'driver', label: 'Driver', color: '#2563eb', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H9.6c-.5 0-.9.4-1.2.8L7.2 9H4.5c-.5 0-.9.4-1.2.8L2 11v6c0 .6.4 1 1 1h1"/>
        <circle cx="7" cy="17" r="2"/>
        <path d="M9 17h6"/>
        <circle cx="17" cy="17" r="2"/>
      </svg>
    ) },
    { key: 'passenger', label: 'Passenger', color: '#7c3aed', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0"/>
        <path d="M6 21v-2a6 6 0 0 1 12 0v2"/>
      </svg>
    ) },
    { key: 'admin', label: 'Admin', color: '#0f172a', icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="3"/>
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c0 .6.4 1.2 1 1.5H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z"/>
      </svg>
    ) },
  ]

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!loginData.email || !loginData.password) {
      setError('Email and password are required')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')
      const response = await axios.post(`${API_BASE}/auth/login`, loginData)
      const { access_token, role, name, user_id } = response.data
      
      // Store all user data in localStorage immediately
      localStorage.setItem('rideway_token', access_token)
      localStorage.setItem('rideway_role', role)
      localStorage.setItem('rideway_user_name', name)
      localStorage.setItem('rideway_user_id', user_id)
      
      // Call onLogin immediately with all required user data
      onLogin({ token: access_token, role, name, user_id })
      
      // Show success message very briefly, then navigate
      setSuccess('Signed in successfully')
      
      // Navigate to portal after a brief delay to show success message
      setTimeout(() => {
        navigate(role === 'driver' ? '/driver-portal' : role === 'admin' ? '/admin-portal' : '/passenger-portal')
      }, 500)
    } catch (err) {
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        String(err) ||
        'Login failed. Please try again.'
      setError(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()

    if (!registerData.name || !registerData.email || !registerData.password) {
      setError('Name, email, and password are required')
      return
    }

    if (registerData.password !== registerData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (registerData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')
      const response = await axios.post(`${API_BASE}/auth/register`, {
        name: registerData.name,
        email: registerData.email,
        phone: registerData.phone || null,
        password: registerData.password,
        role: registerData.role,
      })
      if (registerData.role === 'driver') {
        setSuccess('Account created successfully. Your driver verification is pending.')
        setVerificationPending(true)
        return
      }

      if (response.data?.access_token) {
        const { access_token, role, name, user_id } = response.data
        localStorage.setItem('rideway_token', access_token)
        localStorage.setItem('rideway_role', role)
        localStorage.setItem('rideway_user_name', name)
        localStorage.setItem('rideway_user_id', user_id)
        setSuccess('Account created successfully')
        onLogin({ token: access_token, role, name, user_id })
        setTimeout(() => {
          navigate(role === 'driver' ? '/driver-portal' : role === 'admin' ? '/admin-portal' : '/passenger-portal')
        }, 500)
        return
      }

      const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
        email: registerData.email,
        password: registerData.password
      })
      const { access_token, role, name, user_id } = loginResponse.data
      localStorage.setItem('rideway_token', access_token)
      localStorage.setItem('rideway_role', role)
      localStorage.setItem('rideway_user_name', name)
      localStorage.setItem('rideway_user_id', user_id)
      setSuccess('Account created successfully')
      onLogin({ token: access_token, role, name, user_id })
      setTimeout(() => {
        navigate(role === 'driver' ? '/driver-portal' : role === 'admin' ? '/admin-portal' : '/passenger-portal')
      }, 500)
    } catch (err) {
      const errMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        err?.message ||
        String(err) ||
        'Registration failed. Please try again.'
      setError(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const pageStyle = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'stretch',
    backgroundColor: '#f8fafc',
  }

  const heroStyle = {
    flex: '0 0 45%',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 60%, #2563eb 100%)',
    color: 'white',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: '2rem',
    padding: '3rem 3.5rem',
    minHeight: '100vh',
  }

  const heroTitleStyle = {
    fontFamily: 'Poppins, sans-serif',
    fontSize: 'clamp(36px, 4vw, 52px)',
    fontWeight: '800',
    lineHeight: 1.15,
    maxWidth: '520px',
  }

  const heroSubtitleStyle = {
    fontSize: '18px',
    color: 'rgba(255,255,255,0.85)',
    maxWidth: '420px',
  }

  const badgeRowStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '12px',
    maxWidth: '560px',
  }

  const badgeStyle = {
    background: 'rgba(255,255,255,0.1)',
    backdropFilter: 'blur(10px)',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: '12px',
    padding: '14px 20px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    color: 'white',
    fontSize: '14px',
    fontWeight: '500',
  }

  const badgeIconStyle = {
    width: '18px',
    height: '18px',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  }

  const routePillStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.07)',
    borderRadius: '50px',
    padding: '10px 20px',
    gap: '0',
  }

  const routeChipStyle = {
    background: 'rgba(255,255,255,0.12)',
    borderRadius: '50px',
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: '700',
    color: 'white',
  }

  const routeConnectorStyle = {
    flex: '1 1 40px',
    height: '1px',
    background: 'rgba(255,255,255,0.25)',
    minWidth: '40px',
    margin: '0 10px',
  }

  const formPanelStyle = {
    flex: '0 0 55%',
    backgroundColor: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '2rem',
  }

  const logoStyle = {
    fontFamily: 'Poppins, sans-serif',
    fontSize: '24px',
    fontWeight: '800',
    color: '#2563eb',
    marginBottom: '6px',
  }

  const taglineStyle = {
    color: '#64748b',
    fontSize: '13px',
    marginBottom: '28px',
    fontWeight: '600',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  }

  const tabsStyle = {
    display: 'flex',
    gap: '18px',
    marginBottom: '24px',
    borderBottom: '1px solid #e5e7eb',
  }

  const tabStyle = (isActive) => ({
    padding: '10px 2px',
    border: 'none',
    backgroundColor: 'transparent',
    color: isActive ? '#111827' : '#94a3b8',
    fontSize: '15px',
    fontWeight: isActive ? '700' : '600',
    borderBottom: isActive ? '2px solid #16a34a' : '2px solid transparent',
    transition: 'all 0.2s ease',
  })

  const labelStyle = {
    fontSize: '13px',
    fontWeight: '600',
    color: '#374151',
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    marginBottom: '8px',
  }

  const formGroupStyle = {
    marginBottom: '18px',
  }

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    border: '1.5px solid #e5e7eb',
    borderRadius: '10px',
    fontSize: '15px',
    transition: 'all 0.2s ease',
    backgroundColor: '#ffffff',
  }

  const passwordWrapperStyle = {
    position: 'relative',
  }

  const toggleStyle = {
    position: 'absolute',
    right: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    border: 'none',
    background: 'transparent',
    color: '#64748b',
    fontSize: '12px',
    fontWeight: '600',
    textTransform: 'uppercase',
  }

  const buttonStyle = {
    width: '100%',
    height: '52px',
    backgroundColor: '#16a34a',
    color: 'white',
    borderRadius: '10px',
    fontSize: '16px',
    fontWeight: '600',
    transition: 'all 0.2s ease',
  }

  const errorBoxStyle = {
    backgroundColor: '#fef2f2',
    borderLeft: '4px solid #ef4444',
    color: '#991b1b',
    padding: '12px 14px',
    borderRadius: '8px',
    marginBottom: '18px',
    fontSize: '13px',
    fontWeight: '500',
  }

  const successBoxStyle = {
    backgroundColor: '#ecfdf3',
    borderLeft: '4px solid #16a34a',
    color: '#14532d',
    padding: '12px 14px',
    borderRadius: '8px',
    marginBottom: '18px',
    fontSize: '13px',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  }

  const roleGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: '10px',
  }

  const roleCardStyle = (roleKey, color) => ({
    border: registerData.role === roleKey ? `2px solid ${color}` : '1.5px solid #e5e7eb',
    backgroundColor: registerData.role === roleKey ? 'rgba(37,99,235,0.08)' : 'white',
    borderRadius: '10px',
    padding: '12px 10px',
    textAlign: 'center',
    cursor: 'pointer',
    transform: registerData.role === roleKey ? 'scale(1.02)' : 'scale(1)',
    transition: 'all 0.2s ease',
    fontSize: '13px',
    fontWeight: '600',
    color: '#0f172a',
  })

  const roleIconStyle = {
    display: 'block',
    fontSize: '18px',
    marginBottom: '6px',
  }

  const helperTextStyle = {
    fontSize: '12px',
    color: '#64748b',
    marginTop: '8px',
  }

  const linkStyle = {
    marginTop: '20px',
    fontSize: '13px',
    color: '#2563eb',
    fontWeight: '600',
    background: 'transparent',
    border: 'none',
    textAlign: 'left',
    padding: 0,
  }

  const topAccentStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '3px',
    background: 'linear-gradient(90deg, #2563eb, #7c3aed, #16a34a)',
  }

  return (
    <div style={{ ...pageStyle, position: 'relative' }}>
      <div style={topAccentStyle} />
      <style>{`
        .auth-input:focus {
          outline: none;
          border-color: #16a34a;
          box-shadow: 0 0 0 3px rgba(22, 163, 74, 0.1);
        }
        .auth-button:hover:not(:disabled) {
          background-color: #15803d;
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(22, 163, 74, 0.25);
        }
        .auth-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .success-icon {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background: #16a34a;
          color: white;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          animation: pop 0.4s ease;
        }
        @keyframes pop {
          0% { transform: scale(0.6); opacity: 0.5; }
          100% { transform: scale(1); opacity: 1; }
        }
        @media (max-width: 768px) {
          .page-wrap { flex-direction: column; }
          .hero-panel { 
            flex-basis: auto; 
            padding: 2rem 1.5rem; 
            min-height: 100px;
            justify-content: flex-start;
          }
          .hero-panel .badge-row,
          .hero-panel .route-pill,
          .hero-panel .social-proof {
            display: none;
          }
          .form-panel { 
            flex-basis: auto; 
            padding: 2rem 1.5rem; 
          }
        }
      `}</style>

      <div className="page-wrap" style={{ display: 'flex', width: '100%' }}>
        <section className="hero-panel" style={heroStyle}>
          <h1 style={heroTitleStyle}>Travel smarter. Share the ride.</h1>
          <p style={heroSubtitleStyle}>Connect with verified drivers across India</p>

          <div className="badge-row" style={badgeRowStyle}>
            <div style={badgeStyle}>
              <div style={badgeIconStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              </div>
              Verified Drivers
            </div>
            <div style={badgeStyle}>
              <div style={badgeIconStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/>
                </svg>
              </div>
              Transparent Pricing
            </div>
            <div style={badgeStyle}>
              <div style={badgeIconStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <circle cx="12" cy="16" r="1"/>
                  <path d="m7 11 1.5-1.5a2.5 2.5 0 0 1 3.5 0L16 11"/>
                </svg>
              </div>
              Safe & Secure
            </div>
            <div style={badgeStyle}>
              <div style={badgeIconStyle}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                </svg>
              </div>
              24/7 AI Support
            </div>
          </div>

          <div className="route-pill" style={routePillStyle}>
            <div style={routeChipStyle}>📍 Coimbatore</div>
            <div style={routeConnectorStyle} />
            <div style={routeChipStyle}>◉ Salem</div>
            <div style={routeConnectorStyle} />
            <div style={routeChipStyle}>🏁 Chennai</div>
          </div>

          <div className="social-proof" style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)' }}>
            Join 500+ travelers sharing rides across South India
          </div>
        </section>

        <section className="form-panel" style={formPanelStyle}>
          <div style={{ maxWidth: '420px', width: '100%' }}>
            <button
              type="button"
              onClick={() => navigate('/')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#2563eb',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = '#1d4ed8'}
              onMouseLeave={(e) => e.target.style.color = '#2563eb'}
            >
              ← Back to home
            </button>
            <div style={logoStyle}>RideWay</div>
            <div style={taglineStyle}>Smart Carpooling Platform</div>

            {verificationPending ? (
              <div style={{ marginTop: '2rem' }}>
                {success && (
                  <div style={successBoxStyle}>
                    <span className="success-icon">✓</span>
                    {success}
                  </div>
                )}
                <h2 style={{ fontSize: '22px', color: '#111827', marginBottom: '16px' }}>
                  Verification Pending
                </h2>
                <p style={{ color: '#475569', fontSize: '15px', lineHeight: 1.7, marginBottom: '24px' }}>
                  Your account is created. Complete the form below to get verified:
                </p>
                <a
                  href={verificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    padding: '14px 18px',
                    backgroundColor: '#16a34a',
                    color: 'white',
                    borderRadius: '12px',
                    textDecoration: 'none',
                    fontWeight: '700',
                    fontSize: '15px'
                  }}
                >
                  Open Verification Form
                </a>
                <div style={{ marginTop: '24px', color: '#64748b', fontSize: '13px' }}>
                  You will not be able to access the Driver Portal until admin verification is complete.
                </div>
              </div>
            ) : (
              <>
                <div style={tabsStyle}>
                  <button type="button" style={tabStyle(activeTab === 'login')} onClick={() => setActiveTab('login')}>
                    Sign In
                  </button>
                  <button type="button" style={tabStyle(activeTab === 'register')} onClick={() => setActiveTab('register')}>
                    Create Account
                  </button>
                </div>

                {error && <div style={errorBoxStyle}>{String(error)}</div>}
                {success && (
                  <div style={successBoxStyle}>
                    <span className="success-icon">✓</span>
                    {success}
                  </div>
                )}

                {activeTab === 'login' && (
                  <form onSubmit={handleLogin}>
                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Email Address</label>
                      <input
                        className="auth-input"
                        type="email"
                        placeholder="you@example.com"
                        value={loginData.email}
                        onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Password</label>
                      <div style={passwordWrapperStyle}>
                        <input
                          className="auth-input"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={loginData.password}
                          onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          style={toggleStyle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>

                    <button type="submit" className="auth-button" style={buttonStyle} disabled={loading}>
                      {loading ? 'Signing In...' : 'Sign In'}
                    </button>
                  </form>
                )}

                {activeTab === 'register' && (
                  <form onSubmit={handleRegister}>
                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Full Name</label>
                      <input
                        className="auth-input"
                        type="text"
                        placeholder="John Doe"
                        value={registerData.name}
                        onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Email Address</label>
                      <input
                        className="auth-input"
                        type="email"
                        placeholder="you@example.com"
                        value={registerData.email}
                        onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                        style={inputStyle}
                      />
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Phone</label>
                      <input
                        className="auth-input"
                        type="tel"
                        placeholder="+91 9876543210"
                        value={registerData.phone}
                        onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                        style={inputStyle}
                      />
                      <div style={helperTextStyle}>8-20 digits (optional)</div>
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Choose Role</label>
                      <div style={roleGridStyle}>
                        {roles.map((role) => (
                          <button
                            type="button"
                            key={role.key}
                            style={roleCardStyle(role.key, role.color)}
                            onClick={() => setRegisterData({ ...registerData, role: role.key })}
                          >
                            <span style={roleIconStyle}>{role.icon}</span>
                            {role.label}
                          </button>
                        ))}
                      </div>
                      {registerData.role === 'driver' && (
                        <>
                          <div style={{ ...helperTextStyle, color: '#f59e0b' }}>
                            Requires admin approval (1-2 hours)
                          </div>
                          <div style={{ fontSize: '13px', color: '#64748b', marginTop: '12px' }}>
                            As a driver, you'll need to complete verification after registration.
                            A verification form link will be sent — you can also open it now:
                          </div>
                          <a
                            href={verificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-block',
                              marginTop: '10px',
                              fontSize: '13px',
                              color: '#16a34a',
                              fontWeight: '700',
                              textDecoration: 'none'
                            }}
                          >
                            Open Verification Form →
                          </a>
                        </>
                      )}
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Password</label>
                      <div style={passwordWrapperStyle}>
                        <input
                          className="auth-input"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={registerData.password}
                          onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          style={toggleStyle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                      <div style={helperTextStyle}>Minimum 6 characters</div>
                    </div>

                    <div style={formGroupStyle}>
                      <label style={labelStyle}>Confirm Password</label>
                      <div style={passwordWrapperStyle}>
                        <input
                          className="auth-input"
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={registerData.confirmPassword}
                          onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                          style={inputStyle}
                        />
                        <button
                          type="button"
                          style={toggleStyle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? 'Hide' : 'Show'}
                        </button>
                      </div>
                    </div>

                    <button type="submit" className="auth-button" style={buttonStyle} disabled={loading}>
                      {loading ? 'Creating Account...' : 'Create Account'}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  style={linkStyle}
                  onClick={() => setActiveTab(activeTab === 'login' ? 'register' : 'login')}
                >
                  {activeTab === 'login' ? 'New to RideWay? Create account →' : 'Already have an account? Sign in →'}
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

export default LoginPage
