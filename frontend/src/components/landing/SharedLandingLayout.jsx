import React from 'react'
import { useNavigate } from 'react-router-dom'

const SharedLandingLayout = ({ children }) => {
  const navigate = useNavigate()

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navigation */}
      <nav style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '20px 40px',
        background: 'white',
        borderBottom: '1px solid #e5e7eb'
      }}>
        <div style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a' }}>
          🚗 RideWay
        </div>
        <button
          onClick={() => navigate('/login')}
          style={{
            padding: '10px 24px',
            background: 'white',
            color: '#0f172a',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = '#f3f4f6'
            e.target.style.borderColor = '#9ca3af'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'white'
            e.target.style.borderColor = '#d1d5db'
          }}
        >
          Sign In
        </button>
      </nav>

      {/* Content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* Footer */}
      <footer style={{
        background: '#0f172a',
        color: '#e5e7eb',
        padding: '40px',
        marginTop: '60px'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '40px',
          marginBottom: '30px'
        }}>
          <div>
            <div style={{ fontSize: '18px', fontWeight: '700', color: 'white', marginBottom: '8px' }}>
              🚗 RideWay
            </div>
            <p style={{ fontSize: '14px', color: '#9ca3af', margin: '0' }}>
              Smart Carpooling Platform
            </p>
          </div>
          <div style={{
            display: 'flex',
            gap: '20px',
            justifyContent: 'flex-end',
            alignItems: 'flex-start'
          }}>
            <button
              onClick={() => navigate('/passenger-landing')}
              style={{
                background: 'transparent',
                color: '#e5e7eb',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = 'white'}
              onMouseLeave={(e) => e.target.style.color = '#e5e7eb'}
            >
              Passenger
            </button>
            <button
              onClick={() => navigate('/driver-landing')}
              style={{
                background: 'transparent',
                color: '#e5e7eb',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = 'white'}
              onMouseLeave={(e) => e.target.style.color = '#e5e7eb'}
            >
              Driver
            </button>
            <button
              onClick={() => navigate('/admin-landing')}
              style={{
                background: 'transparent',
                color: '#e5e7eb',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                transition: 'color 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.color = 'white'}
              onMouseLeave={(e) => e.target.style.color = '#e5e7eb'}
            >
              Admin
            </button>
          </div>
        </div>
        <div style={{
          borderTop: '1px solid #1f2937',
          paddingTop: '20px',
          textAlign: 'center',
          fontSize: '13px',
          color: '#6b7280'
        }}>
          © 2026 RideWay. Built for South India.
        </div>
      </footer>
    </div>
  )
}

export default SharedLandingLayout
