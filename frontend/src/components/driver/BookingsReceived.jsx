import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { getDriverBookings } from '../../api/axios'

const BookingsReceived = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    fetchBookings()
    const interval = setInterval(fetchBookings, 30000) // Poll every 30 seconds for real-time updates
    return () => clearInterval(interval)
  }, [])

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const driverBookings = await getDriverBookings()
      setBookings(driverBookings)
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch bookings'
      setErrorMsg(errMsg)
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  const handleEndRide = async (bookingId) => {
    if (!window.confirm('Are you sure you want to end this ride? This will release payment to you.')) return

    try {
      await axios.post(`/rides/bookings/driver/end/${bookingId}`)
      await fetchBookings()
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to end ride'
      setErrorMsg(errMsg)
    }
  }

  if (bookings.length === 0 && !loading) {
    return (
      <div style={{ maxWidth: '800px' }}>
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b', fontSize: '16px' }}>
            Please offer a ride first to receive bookings.
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading bookings...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1000px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      {errorMsg && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '14px'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {bookings.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>No bookings received yet.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              background: 'white',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
          >
            <thead>
              <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Passenger
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Pickup
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Dropoff
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Booked At
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Payment Status
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Ride Status
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking, idx) => (
                <tr
                  key={booking.id}
                  style={{
                    borderBottom: idx < bookings.length - 1 ? '1px solid #e2e8f0' : 'none',
                    background: idx % 2 === 0 ? 'white' : '#f8fafc'
                  }}
                >
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                    {booking.user_name}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.pickup || '-'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.dropoff || '-'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.booked_at || '-'}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span
                      style={{
                        background: booking.paymentStatus === 'confirmed' ? '#dcfce7' : booking.paymentStatus === 'pending' ? '#fef3c7' : '#fee2e2',
                        color: booking.paymentStatus === 'confirmed' ? '#166534' : booking.paymentStatus === 'pending' ? '#92400e' : '#991b1b',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      {booking.paymentStatus}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span
                      style={{
                        background: booking.ride_status === 'completed' ? '#dcfce7' : booking.ride_status === 'started' ? '#dbeafe' : '#f3f4f6',
                        color: booking.ride_status === 'completed' ? '#166534' : booking.ride_status === 'started' ? '#1d4ed8' : '#374151',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      {booking.ride_status === 'completed' ? '✅ Completed' : booking.ride_status === 'started' ? '🚗 In Progress' : '📅 Booked'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    {booking.ride_status === 'started' && (
                      <button
                        onClick={() => handleEndRide(booking.id)}
                        style={{
                          padding: '6px 12px',
                          background: '#2563eb',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = '#1d4ed8'
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = '#2563eb'
                        }}
                      >
                        End Ride
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default BookingsReceived
