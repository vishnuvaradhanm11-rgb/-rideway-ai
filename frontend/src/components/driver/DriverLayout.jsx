import React, { useEffect, useState } from 'react'
import axios from '../../api/axios'
import OfferRide from './OfferRide'
import MyRides from './MyRides'
import BookingsReceived from './BookingsReceived'
import Earnings from './Earnings'
import Notifications from './Notifications'
import Reviews from './Reviews'

const DriverLayout = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('my-rides')
  const [hoverTab, setHoverTab] = useState(null)
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const driverName = localStorage.getItem('rideway_driver_name') || localStorage.getItem('rideway_user_name') || ''
        const endpoint = driverName
          ? `/notifications/driver/${encodeURIComponent(driverName)}`
          : '/notifications/driver/me'
        const response = await axios.get(endpoint)
        const notes = response.data || []
        const lastReadAt = localStorage.getItem('rideway_driver_notifications_read_at')
        const isBeforeOrEqual = (dateValue, compareValue) => {
          if (!dateValue || !compareValue) return false
          const date = new Date(dateValue)
          const compare = new Date(compareValue)
          if (Number.isNaN(date.getTime()) || Number.isNaN(compare.getTime())) return false
          return date.getTime() <= compare.getTime()
        }
        const unread = notes.filter((note) => {
          if (note.read ?? note.is_read) return false
          return !isBeforeOrEqual(note.created_at, lastReadAt)
        }).length
        setUnreadNotifications(unread)
      } catch {
        setUnreadNotifications(0)
      }
    }

    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  const tabs = [
    { id: 'my-rides', label: 'My Rides', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H9.6c-.5 0-.9.4-1.2.8L7.2 9H4.5c-.5 0-.9.4-1.2.8L2 11v6c0 .6.4 1 1 1h1"/>
        <circle cx="7" cy="17" r="2"/>
        <path d="M9 17h6"/>
        <circle cx="17" cy="17" r="2"/>
      </svg>
    ) },
    { id: 'offer', label: 'Offer Ride', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 5v14"/>
        <path d="M5 12h14"/>
      </svg>
    ) },
    { id: 'bookings', label: 'Bookings', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14,2 14,8 20,8"/>
        <line x1="16" y1="13" x2="8" y2="13"/>
        <line x1="16" y1="17" x2="8" y2="17"/>
        <polyline points="10,9 9,9 8,9"/>
      </svg>
    ) },
    { id: 'earnings', label: 'Earnings', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="1" x2="12" y2="23"/>
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
      </svg>
    ) },
    { id: 'reviews', label: 'Reviews', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
    ) },
    { id: 'notifications', label: 'Notifications', icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
      </svg>
    ) }
  ]

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        background: '#f8fafc',
        fontFamily: "'Inter', -apple-system, sans-serif",
        fontSize: '14px',
        color: '#374151',
        lineHeight: 1.6
      }}
    >
      {/* Sidebar */}
      <aside style={{
        width: '280px',
        background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
        color: 'white',
        padding: '24px 0',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '2px 0 10px rgba(0,0,0,0.1)'
      }}>
        {/* Logo */}
        <div style={{ padding: '0 24px 32px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#60a5fa', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            RideWay Driver
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Driver Portal
          </p>
        </div>

        {/* Navigation */}
        <nav style={{ flex: 1 }}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            const isHovered = hoverTab === tab.id
            const buttonStyle = {
              width: '100%',
              padding: '16px 24px',
              border: 'none',
              background: 'transparent',
              color: isActive ? '#2563eb' : '#6b7280',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: isActive ? '600' : '500',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              borderLeft: isActive ? '3px solid #2563eb' : isHovered ? '3px solid #d1d5db' : '3px solid transparent',
              transition: 'all 0.2s ease'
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
                {tab.id === 'notifications' ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>{tab.label}</span>
                    {unreadNotifications > 0 && (
                      <span style={{
                        minWidth: '20px',
                        height: '20px',
                        borderRadius: '999px',
                        background: '#ef4444',
                        color: 'white',
                        fontSize: '11px',
                        fontWeight: '700',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0 6px'
                      }}>
                        {unreadNotifications}
                      </span>
                    )}
                  </span>
                ) : (
                  tab.label
                )}
              </button>
            )
          })}
        </nav>

        {/* Logout */}
        <div style={{ padding: '0 24px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '16px' }}>
          <button
            onClick={onLogout}
            style={{
              width: '100%',
              padding: '12px 16px',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#fca5a5',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600',
              letterSpacing: '0.02em',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = 'rgba(239, 68, 68, 0.2)'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'rgba(239, 68, 68, 0.1)'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '8px' }}>
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16,17 21,12 16,7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '32px', overflowY: 'auto' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {activeTab === 'my-rides' && <MyRides />}
          {activeTab === 'offer' && <OfferRide />}
          {activeTab === 'bookings' && <BookingsReceived />}
          {activeTab === 'earnings' && <Earnings />}
          {activeTab === 'reviews' && <Reviews />}
          {activeTab === 'notifications' && (
            <Notifications onUnreadCountChange={setUnreadNotifications} />
          )}
        </div>
      </main>
    </div>
  )
}

export default DriverLayout
