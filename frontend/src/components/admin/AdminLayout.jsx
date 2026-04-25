import React, { useState } from 'react'
import Overview from './Overview'
import DriverApprovals from './DriverApprovals'
import AllRides from './AllRides'
import AllBookings from './AllBookings'
import PaymentManagement from './PaymentManagement'
import Analytics from './Analytics'

const AdminLayout = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview')
  const [hoverTab, setHoverTab] = useState(null)

  const tabs = [
    { id: 'overview', label: '📊 Overview' },
    { id: 'approvals', label: '✅ Driver Approvals' },
    { id: 'rides', label: '🚗 All Rides' },
    { id: 'bookings', label: '📋 All Bookings' },
    { id: 'payments', label: '💳 Payments' },
    { id: 'analytics', label: '📈 Analytics' }
  ]

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f8fafc',
        fontFamily: "'Inter', -apple-system, sans-serif",
        fontSize: '14px',
        color: '#374151',
        lineHeight: 1.6
      }}
    >
      {/* Header */}
      <header
        style={{
          background: 'linear-gradient(135deg, #4c1d95, #7c3aed)',
          color: 'white',
          padding: '16px 24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 100
        }}
      >
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '700', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
          📊 Admin Dashboard
        </h1>
        <button
          onClick={onLogout}
          style={{
            padding: '8px 16px',
            background: 'rgba(255,255,255,0.2)',
            border: '1px solid white',
            color: 'white',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            letterSpacing: '0.02em',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = 'rgba(255,255,255,0.3)'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'rgba(255,255,255,0.2)'
          }}
        >
          Logout
        </button>
      </header>

      {/* Navigation Tabs */}
      <nav
        style={{
          background: 'white',
          borderBottom: '2px solid #e5e7eb',
          marginBottom: 0,
          padding: '0 24px',
          display: 'flex',
          gap: '8px'
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          const isHovered = hoverTab === tab.id
          const buttonStyle = {
            padding: '14px 20px',
            border: 'none',
            background: 'transparent',
            color: isActive ? '#7c3aed' : '#6b7280',
            fontSize: '14px',
            fontWeight: isActive ? '600' : '500',
            cursor: 'pointer',
            borderBottom: isActive ? '3px solid #7c3aed' : isHovered ? '3px solid #d1d5db' : '3px solid transparent',
            marginBottom: '-2px',
            transition: 'all 0.2s',
            fontFamily: "'Inter', sans-serif"
          }

          if (!isActive && isHovered) {
            buttonStyle.color = '#374151'
          }

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={buttonStyle}
              onMouseEnter={() => setHoverTab(tab.id)}
              onMouseLeave={() => setHoverTab(null)}
            >
              {tab.label}
            </button>
          )
        })}
      </nav>

      {/* Content */}
      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
        {activeTab === 'overview' && <Overview />}
        {activeTab === 'approvals' && <DriverApprovals />}
        {activeTab === 'rides' && <AllRides />}
        {activeTab === 'bookings' && <AllBookings />}
        {activeTab === 'payments' && <PaymentManagement />}
        {activeTab === 'analytics' && <Analytics />}
      </main>
    </div>
  )
}

export default AdminLayout
