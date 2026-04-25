import React, { useEffect, useState } from 'react'
import axios from '../../api/axios'
import { timeAgo } from '../../utils/timeUtils'

const Notifications = ({ onUnreadCountChange }) => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    fetchNotifications()
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  const getDriverName = () => (
    localStorage.getItem('rideway_driver_name') || localStorage.getItem('rideway_user_name') || ''
  )

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const driverName = getDriverName()
      const endpoint = driverName
        ? `/notifications/driver/${encodeURIComponent(driverName)}`
        : '/notifications/driver/me'
      const response = await axios.get(endpoint)
      const lastReadAt = localStorage.getItem('rideway_driver_notifications_read_at')
      const isBeforeOrEqual = (dateValue, compareValue) => {
        if (!dateValue || !compareValue) return false
        const date = new Date(dateValue)
        const compare = new Date(compareValue)
        if (Number.isNaN(date.getTime()) || Number.isNaN(compare.getTime())) return false
        return date.getTime() <= compare.getTime()
      }
      const normalized = (response.data || []).map((note, index) => ({
        id: note.id ?? `${note.type || 'note'}-${index}`,
        type: note.type || 'new_booking',
        message: note.message || '',
        created_at: note.created_at,
        read: Boolean(note.read ?? note.is_read) || isBeforeOrEqual(note.created_at, lastReadAt)
      }))
      setNotifications(normalized)
      if (onUnreadCountChange) {
        onUnreadCountChange(normalized.filter((note) => !note.read).length)
      }
      setErrorMsg('')
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to load notifications'
      setErrorMsg(errMsg)
      setNotifications([])
      if (onUnreadCountChange) {
        onUnreadCountChange(0)
      }
    } finally {
      setLoading(false)
    }
  }

  const getBorderColor = (type) => {
    switch (type) {
      case 'new_booking':
        return '#3b82f6'
      case 'payment_received':
        return '#22c55e'
      case 'booking_cancelled':
        return '#ef4444'
      case 'ride_reminder':
        return '#f59e0b'
      default:
        return '#94a3b8'
    }
  }

  const unreadCount = notifications.filter((note) => !note.read).length

  const handleMarkAllRead = () => {
    localStorage.setItem('rideway_driver_notifications_read_at', new Date().toISOString())
    setNotifications((prev) => prev.map((note) => ({ ...note, read: true })))
    if (onUnreadCountChange) {
      onUnreadCountChange(0)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading notifications...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            Notifications
          </h1>
          <p style={{ margin: 0, fontSize: '13px', color: '#6b7280', fontWeight: '400' }}>
            Stay updated on your ride bookings and activities
          </p>
        </div>
        <button
          onClick={handleMarkAllRead}
          disabled={notifications.length === 0 || unreadCount === 0}
          style={{
            padding: '10px 16px',
            borderRadius: '999px',
            border: '1px solid #e2e8f0',
            background: unreadCount > 0 ? '#0f172a' : '#f1f5f9',
            color: unreadCount > 0 ? 'white' : '#94a3b8',
            fontSize: '13px',
            fontWeight: '600',
            cursor: unreadCount > 0 ? 'pointer' : 'not-allowed'
          }}
        >
          Mark all read
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '24px',
            fontSize: '14px',
            border: '1px solid #fecaca'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {notifications.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '16px',
            padding: '64px',
            textAlign: 'center',
            boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
            border: '1px solid #e5e7eb'
          }}
        >
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1" style={{ margin: '0 auto 24px' }}>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg>
          <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '600', color: '#1f2937' }}>
            No new notifications
          </h3>
          <p style={{ margin: 0, fontSize: '16px', color: '#6b7280' }}>
            Notifications appear here when passengers book your rides.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {notifications.map((note) => (
            <div
              key={note.id}
              style={{
                background: note.read ? 'white' : '#f8fafc',
                borderRadius: '12px',
                padding: '20px',
                border: '1px solid #e5e7eb',
                borderLeft: `6px solid ${getBorderColor(note.type)}`,
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: '600', color: '#0f172a' }}>
                    {note.message}
                  </p>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>
                    {timeAgo(note.created_at)}
                  </p>
                </div>
                {!note.read && (
                  <span style={{
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: '#e2e8f0',
                    fontSize: '11px',
                    fontWeight: '700',
                    letterSpacing: '0.08em',
                    color: '#475569',
                    textTransform: 'uppercase'
                  }}>
                    New
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Notifications
