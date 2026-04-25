import React, { useState, useEffect } from 'react'
import axios, { getRides, getAllBookings, getDrivers } from '../../api/axios'
import { toIST } from '../../utils/timeUtils'

const Overview = () => {
  const [stats, setStats] = useState({
    totalDrivers: 0,
    totalRides: 0,
    totalBookings: 0,
    totalRevenue: 0,
    recentBookings: []
  })
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  const fmt = (ts) => {
    if (!ts) return '-'
    return toIST(ts)
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const [rides, bookings] = await Promise.all([getRides(), getAllBookings()])
      const recentBookings = bookings.slice(-5).reverse()

      let totalDrivers = 0
      let totalRides = rides.length
      let totalBookings = bookings.length
      let totalRevenue = rides.reduce((sum, ride) => {
        const rideBookingsCount = bookings.filter((b) => b.ride_id === ride.id).length
        return sum + (ride.fare_estimate || 0) * rideBookingsCount
      }, 0)

      try {
        const statsRes = await axios.get('/admin/stats')
        const data = statsRes?.data || {}
        totalDrivers = data.total_drivers ?? totalDrivers
        totalRides = data.total_rides ?? totalRides
        totalBookings = data.total_bookings ?? totalBookings
        totalRevenue = data.total_revenue ?? totalRevenue
      } catch {
        const [drivers, pending] = await Promise.all([
          getDrivers(),
          axios.get('/admin/drivers/pending')
        ])
        const pendingCount = Array.isArray(pending?.data) ? pending.data.length : 0
        totalDrivers = drivers.length + pendingCount
      }

      setStats({
        totalDrivers,
        totalRides,
        totalBookings,
        totalRevenue,
        recentBookings
      })
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch stats'
      setErrorMsg(errMsg)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading dashboard data...</p>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      {errorMsg && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '24px',
            fontSize: '14px'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {/* KPI Cards Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px',
          marginBottom: '32px'
        }}
      >
        {/* Total Drivers */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderTop: '4px solid #2563eb'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Total Drivers
          </p>
          <p style={{ margin: 0, fontSize: '36px', fontWeight: '700', color: '#2563eb', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {stats.totalDrivers}
          </p>
        </div>

        {/* Total Rides */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderTop: '4px solid #16a34a'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Total Rides
          </p>
          <p style={{ margin: 0, fontSize: '36px', fontWeight: '700', color: '#16a34a', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {stats.totalRides}
          </p>
        </div>

        {/* Total Bookings */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderTop: '4px solid #f59e0b'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Total Bookings
          </p>
          <p style={{ margin: 0, fontSize: '36px', fontWeight: '700', color: '#f59e0b', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {stats.totalBookings}
          </p>
        </div>

        {/* Total Revenue */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderTop: '4px solid #7c3aed'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Total Revenue
          </p>
          <p style={{ margin: 0, fontSize: '36px', fontWeight: '700', color: '#7c3aed', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            ₹{stats.totalRevenue.toFixed(0)}
          </p>
        </div>
      </div>

      {/* Recent Activity */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}
      >
        <h2 style={{ margin: '0 0 16px 0', fontSize: '20px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
          Recent Bookings
        </h2>

        {stats.recentBookings.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>No recent bookings</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {stats.recentBookings.map((booking, idx) => (
              <div
                key={booking.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '12px',
                  background: idx % 2 === 0 ? 'white' : '#f8fafc',
                  borderLeft: '4px solid #16a34a',
                  borderRadius: '4px'
                }}
              >
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                    {booking.user_name}
                  </p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                    {booking.pickup || '?'} → {booking.dropoff || '?'}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>
                    {fmt(booking.booked_at)}
                  </p>
                  <span
                    style={{
                      background: '#dcfce7',
                      color: '#166534',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: 'bold'
                    }}
                  >
                    Confirmed
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Overview
