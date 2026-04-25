import React from 'react'

const RoleSelector = ({ onSelectRole }) => {
  const roles = [
    {
      id: 'driver',
      emoji: '🚗',
      title: 'Driver Portal',
      color: '#1e3a5f',
      gradient: 'linear-gradient(135deg, #1e3a5f, #2563eb)',
      features: ['Manage your rides', 'Track earnings', 'Accept bookings']
    },
    {
      id: 'passenger',
      emoji: '🧳',
      title: 'Passenger Portal',
      color: '#14532d',
      gradient: 'linear-gradient(135deg, #14532d, #16a34a)',
      features: ['Find & book rides', 'Track my bookings', 'AI assistant']
    },
    {
      id: 'admin',
      emoji: '📊',
      title: 'Admin Dashboard',
      color: '#4c1d95',
      gradient: 'linear-gradient(135deg, #4c1d95, #7c3aed)',
      features: ['View analytics', 'Manage all rides', 'User management']
    }
  ]

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '48px' }}>
        <h1 style={{ fontSize: '48px', color: 'white', margin: '0 0 8px 0' }}>
          🚗 RideWay AI
        </h1>
        <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.7)', margin: 0 }}>
          Choose your role to continue
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '24px',
          flexWrap: 'wrap',
          justifyContent: 'center',
          maxWidth: '1000px'
        }}
      >
        {roles.map((role) => (
          <div
            key={role.id}
            onClick={() => onSelectRole(role.id)}
            style={{
              width: '280px',
              background: role.gradient,
              borderRadius: '12px',
              padding: '32px 24px',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
              color: 'white',
              transform: 'scale(1)',
              ':hover': { transform: 'scale(1.03)' }
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.03)'
              e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)'
              e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)'
            }}
          >
            <div style={{ fontSize: '56px', marginBottom: '16px' }}>
              {role.emoji}
            </div>
            <h2 style={{ fontSize: '24px', margin: '0 0 16px 0', fontWeight: 'bold' }}>
              {role.title}
            </h2>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 24px 0',
                textAlign: 'left'
              }}
            >
              {role.features.map((feature, idx) => (
                <li
                  key={idx}
                  style={{
                    fontSize: '14px',
                    marginBottom: '8px',
                    opacity: 0.95
                  }}
                >
                  ✓ {feature}
                </li>
              ))}
            </ul>
            <button
              style={{
                width: '100%',
                padding: '12px',
                background: 'rgba(255,255,255,0.25)',
                border: '2px solid white',
                color: 'white',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold',
                transition: 'all 0.2s',
                ':hover': {
                  background: 'rgba(255,255,255,0.4)'
                }
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.4)'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255,255,255,0.25)'
              }}
            >
              Enter Portal
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default RoleSelector
