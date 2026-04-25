import React, { useState } from 'react'
import FindRides from './FindRides'
import RideMap from './RideMap'
import MyBookings from './MyBookings'
import AIAssistant from './AIAssistant'
import VoiceAssistant from './VoiceAssistant'

const PassengerLayout = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('find')
  const [hoverTab, setHoverTab] = useState(null)

  const tabs = [
    { id: 'find', label: 'Find Rides', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H9.6c-.5 0-.9.4-1.2.8L7.2 9H4.5c-.5 0-.9.4-1.2.8L2 11v6c0 .6.4 1 1 1h1"/>
        <circle cx="7" cy="17" r="2"/>
        <path d="M9 17h6"/>
        <circle cx="17" cy="17" r="2"/>
      </svg>
    ) },
    { id: 'map', label: 'Map View', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z"/>
        <path d="M9 3v15"/>
        <path d="M15 6v15"/>
      </svg>
    ) },
    { id: 'bookings', label: 'My Bookings', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14,2 14,8 20,8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10,9 9,9 8,9"/>
      </svg>
    ) },
    { id: 'ai', label: 'AI Assistant', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="7" width="18" height="10" rx="2"/>
        <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/>
        <circle cx="9" cy="12" r="1"/>
        <circle cx="15" cy="12" r="1"/>
        <path d="M8 16h8"/>
      </svg>
    ) },
    { id: 'voice', label: 'Voice', icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="9" y="2" width="6" height="12" rx="3"/>
        <path d="M5 10v2a7 7 0 0 0 14 0v-2"/>
        <line x1="12" y1="19" x2="12" y2="22"/>
        <line x1="8" y1="22" x2="16" y2="22"/>
      </svg>
    ) }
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
          background: 'linear-gradient(135deg, #14532d, #16a34a)',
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
          Passenger Portal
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
          borderBottom: '1px solid #e5e7eb',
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
            color: isActive ? '#16a34a' : '#6b7280',
            fontSize: '14px',
            fontWeight: isActive ? '700' : '500',
            cursor: 'pointer',
            borderBottom: isActive ? '3px solid #16a34a' : '3px solid transparent',
            marginBottom: '-1px',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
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
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </nav>

      {/* Content */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        {activeTab === 'find' && <FindRides />}
        {activeTab === 'map' && <RideMap />}
        {activeTab === 'bookings' && <MyBookings />}
        {activeTab === 'ai' && <AIAssistant />}
        {activeTab === 'voice' && <VoiceAssistant />}
      </main>
    </div>
  )
}

export default PassengerLayout
