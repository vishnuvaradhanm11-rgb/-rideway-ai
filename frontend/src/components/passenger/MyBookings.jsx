import 'leaflet/dist/leaflet.css'

import React, { useState, useEffect } from 'react'
import axiosInstance, { getAllBookings, cancelBooking, createReview } from '../../api/axios'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { toIST, timeAgo } from '../../utils/timeUtils'
const carIcon = L.divIcon({
  html: '<div style="font-size:24px">🚗</div>',
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 15]
})

const MapController = ({ center }) => {
  const map = useMap()

  useEffect(() => {
    if (center) {
      map.setView(center, 13)
    }
  }, [center, map])

  return null
}

const TrackingModal = ({ rideId, driverName, ride, onClose }) => {
  const [driverPos, setDriverPos] = useState(null)
  const [connected, setConnected] = useState(false)
  const [distance, setDistance] = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)

  // Calculate distance between two coordinates using Haversine formula
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371 // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLng = (lng2 - lng1) * Math.PI / 180
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  // Poll driver location every 10 seconds
  useEffect(() => {
    const pollLocation = async () => {
      try {
        const response = await axiosInstance.get(`/rides/${rideId}/location`)
        if (response.data) {
          const { lat, lng, timestamp } = response.data
          setDriverPos([lat, lng])
          setLastUpdate(timestamp)
          setConnected(true)

          // Calculate distance to destination if we have dropoff coordinates
          if (ride.dropoff_lat && ride.dropoff_lng) {
            const dist = calculateDistance(lat, lng, ride.dropoff_lat, ride.dropoff_lng)
            setDistance(dist.toFixed(1))
          }
        }
      } catch (error) {
        console.warn('Failed to fetch driver location:', error)
        setConnected(false)
      }
    }

    // Initial poll
    pollLocation()

    // Set up polling every 10 seconds
    const interval = setInterval(pollLocation, 10000)

    return () => clearInterval(interval)
  }, [rideId, ride])

  // Check if ride is completed and close modal
  useEffect(() => {
    if (ride.status === 'completed') {
      onClose()
    }
  }, [ride.status, onClose])

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1200
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '24px',
        width: '92%',
        maxWidth: '640px',
        boxShadow: '0 24px 40px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#0f172a' }}>
              Tracking {driverName}
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#64748b' }}>
              {ride.pickup} → {ride.dropoff}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '999px',
              width: '36px',
              height: '36px',
              cursor: 'pointer',
              fontSize: '18px',
              color: '#475569'
            }}
          >
            ✕
          </button>
        </div>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          borderRadius: '999px',
          background: connected ? '#dcfce7' : '#fef3c7',
          color: connected ? '#166534' : '#92400e',
          fontSize: '12px',
          fontWeight: '600',
          marginBottom: '12px'
        }}>
          {connected ? '🟢 Connected' : '🔴 Connecting...'}
        </div>

        {distance && (
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 12px',
            borderRadius: '999px',
            background: '#e0f2fe',
            color: '#0369a1',
            fontSize: '12px',
            fontWeight: '600',
            marginBottom: '12px'
          }}>
            📍 {distance} km to destination
          </div>
        )}

        {lastUpdate && (
          <div style={{
            fontSize: '11px',
            color: '#64748b',
            marginBottom: '12px',
            textAlign: 'center'
          }}>
            Last updated: {timeAgo(lastUpdate)}
          </div>
        )}

        <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
          <MapContainer
            center={driverPos || [11.0168, 76.9558]}
            zoom={13}
            style={{ height: '350px', width: '100%' }}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {driverPos && (
              <Marker position={driverPos} icon={carIcon}>
                <Popup>Driver is here</Popup>
              </Marker>
            )}
            {driverPos && <MapController center={driverPos} />}
          </MapContainer>
        </div>

        <button
          onClick={onClose}
          style={{
            marginTop: '16px',
            width: '100%',
            padding: '10px 16px',
            background: '#0f172a',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  )
}

const ReviewModal = ({ booking, onClose, onReviewSubmitted }) => {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!rating) return
    setSubmitting(true)
    try {
      await createReview({
        booking_id: booking.id,
        rating: rating,
        comment: comment.trim() || null
      })
      onReviewSubmitted(booking.id)
      onClose()
    } catch (err) {
      alert('Failed to submit review: ' + (err?.response?.data?.detail || err.message))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.45)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1200
    }}>
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '24px',
        width: '92%',
        maxWidth: '420px',
        boxShadow: '0 24px 40px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '700', color: '#0f172a' }}>
            Rate Your Ride
          </h3>
          <button
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '999px',
              width: '36px',
              height: '36px',
              cursor: 'pointer',
              fontSize: '18px',
              color: '#475569'
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '14px' }}>
          {booking.pickup} → {booking.dropoff}
        </p>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
            Rating
          </label>
          <div style={{ display: 'flex', gap: '8px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: star <= rating ? '#fbbf24' : '#e5e7eb'
                }}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>
            Comment (optional)
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience..."
            rows={3}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              resize: 'none',
              fontSize: '14px'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={onClose}
            style={{
              flex: 1,
              padding: '10px 16px',
              background: '#f1f5f9',
              color: '#475569',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || !rating}
            style={{
              flex: 1,
              padding: '10px 16px',
              background: submitting ? '#e5e7eb' : '#16a34a',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: submitting ? 'not-allowed' : 'pointer',
              fontSize: '14px',
              fontWeight: '600'
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </div>
    </div>
  )
}

const MyBookings = () => {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [passengerName, setPassengerName] = useState(localStorage.getItem('rideway_passenger_name') || '')
  const [nameInput, setNameInput] = useState(passengerName)
  const [processingBookingId, setProcessingBookingId] = useState(null)
  const [trackingRide, setTrackingRide] = useState(null)
  const [reviewBooking, setReviewBooking] = useState(null)

  // Add CSS animation for pulsing badge
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `
    document.head.appendChild(style)
    return () => document.head.removeChild(style)
  }, [])

  useEffect(() => {
    if (passengerName) {
      fetchBookings()
      // Auto-refresh every 15 seconds for real-time status updates
      const interval = setInterval(() => fetchBookings(false), 15000)
      return () => clearInterval(interval)
    } else {
      setLoading(false)
    }
  }, [passengerName])

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const allBookings = await getAllBookings()
      const myBookings = allBookings.filter((b) => b.user_name === passengerName)
      // Deduplicate by id
      const uniqueBookings = Array.from(new Map(myBookings.map(b => [b.id, b])).values())
      setBookings(uniqueBookings)
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch bookings'
      // Show friendly message for Not Found error
      const displayMsg = errMsg.includes('not found') || errMsg.includes('Not Found') ? 'Payment setup in progress' : errMsg
      setErrorMsg(displayMsg)
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  const handleSetName = () => {
    if (nameInput.trim()) {
      setPassengerName(nameInput)
      localStorage.setItem('rideway_passenger_name', nameInput)
      fetchBookings()
    }
  }

  const handleCancelBooking = async (rideId, bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return

    try {
      await cancelBooking(rideId, bookingId)
      setBookings((prev) => prev.filter((b) => b.id !== bookingId))
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to cancel booking'
      setErrorMsg(errMsg)
    }
  }

  const handleStartRide = async (bookingId) => {
    try {
      setProcessingBookingId(bookingId)
      await axiosInstance.post(`/rides/bookings/passenger/start/${bookingId}`)
      await fetchBookings()
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to start ride'
      setErrorMsg(errMsg)
    } finally {
      setProcessingBookingId(null)
    }
  }

  const handleEndRide = async (bookingId) => {
    try {
      setProcessingBookingId(bookingId)
      await axiosInstance.post(`/rides/bookings/passenger/end/${bookingId}`)
      await fetchBookings()
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to end ride'
      setErrorMsg(errMsg)
    } finally {
      setProcessingBookingId(null)
    }
  }

  const handlePayNow = async (bookingId) => {
    try {
      setProcessingBookingId(bookingId)
      await axiosInstance.post(`/payments/confirm/${bookingId}`)
      // Update booking immediately in local state
      setBookings(prev => prev.map(b => 
        b.id === bookingId 
          ? { ...b, payment_status: 'held' }
          : b
      ))
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to process payment'
      const displayMsg = errMsg.includes('not found') || errMsg.includes('Not Found') ? 'Payment setup in progress' : errMsg
      setErrorMsg(displayMsg)
    } finally {
      setProcessingBookingId(null)
    }
  }

  const handleTrackRide = (booking) => {
    setTrackingRide({
      rideId: booking.ride_id,
      driverName: booking.driver_name || 'Driver',
      ride: booking.ride || booking
    })
  }

  const handleCloseTracking = () => {
    setTrackingRide(null)
  }

  const handleReviewSubmitted = (bookingId) => {
    // Update the booking to mark review as exists
    setBookings(prev => prev.map(b => 
      b.id === bookingId 
        ? { ...b, review_exists: true }
        : b
    ))
  }

  const handleCloseReview = () => {
    setReviewBooking(null)
  }

  const getPaymentBadge = (status) => {
    switch (status) {
      case 'pending':
        return { label: 'Awaiting Payment', color: '#d97706', bg: '#fef3c7', icon: '⏳' }
      case 'paid':
      case 'held':
        return { label: 'Payment Secured', color: '#2563eb', bg: '#dbeafe', icon: '🔒' }
      case 'completed':
        return { label: 'Completed', color: '#16a34a', bg: '#dcfce7', icon: '✅' }
      case 'refunded':
        return { label: 'Refunded', color: '#6b7280', bg: '#f1f5f9', icon: '↩️' }
      default:
        return { label: 'Awaiting Payment', color: '#d97706', bg: '#fef3c7', icon: '⏳' }
    }
  }

  return (
    <div style={{ maxWidth: '1000px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      {/* Passenger Name Input */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          display: 'flex',
          gap: '12px',
          alignItems: 'center'
        }}
      >
        <input
          type="text"
          placeholder="Enter your name to view bookings"
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleSetName()
            }
          }}
        />
        <button
          onClick={handleSetName}
          style={{
            padding: '10px 20px',
            background: '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600'
          }}
        >
          Search
        </button>
      </div>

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

      {!passengerName ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>Enter your name to view your bookings.</p>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: '32px' }}>
          <p>Loading bookings...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>No bookings found.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {bookings.map((booking) => {
            const badge = getPaymentBadge(booking.payment_status)
            return (
              <div
                key={booking.id}
                style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  border: '1px solid #e2e8f0'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
                    {booking.pickup || '?'} → {booking.dropoff || '?'}
                  </h3>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* Ride Status Badge */}
                    {(() => {
                      const rideStatus = booking.ride?.status || 'scheduled'
                      let statusConfig = { text: 'Scheduled', color: '#6b7280', bg: '#f3f4f6' }

                      if (rideStatus === 'active') {
                        statusConfig = { text: 'Live · In Progress', color: '#16a34a', bg: '#dcfce7', pulse: true }
                      } else if (rideStatus === 'completed') {
                        statusConfig = { text: 'Completed', color: '#6b7280', bg: '#f3f4f6' }
                      } else if (rideStatus === 'cancelled') {
                        statusConfig = { text: 'Cancelled', color: '#dc2626', bg: '#fef2f2' }
                      }

                      return (
                        <span
                          style={{
                            background: statusConfig.bg,
                            color: statusConfig.color,
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            animation: statusConfig.pulse ? 'pulse 2s infinite' : 'none'
                          }}
                        >
                          {statusConfig.text}
                        </span>
                      )
                    })()}
                    <span
                      style={{
                        background: badge.bg,
                        color: badge.color,
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 'bold'
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>Booked At</p>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      {booking.booked_at ? toIST(booking.booked_at) : '-'}
                    </p>
                  </div>
                  <div>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>Booking ID</p>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      #{booking.id}
                    </p>
                  </div>
                </div>

                {booking.ride_started_at && (
                  <div style={{ marginBottom: '12px', padding: '8px', background: '#f8fafc', borderRadius: '6px' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>Ride Started</p>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      {toIST(booking.ride_started_at)}
                    </p>
                  </div>
                )}

                {booking.ride_completed_at && (
                  <div style={{ marginBottom: '12px', padding: '8px', background: '#f0fdf4', borderRadius: '6px' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#16a34a' }}>Ride Completed</p>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      {toIST(booking.ride_completed_at)}
                    </p>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {booking.payment_status === 'pending' && (
                    <>
                      <button
                        onClick={() => handlePayNow(booking.id)}
                        disabled={processingBookingId === booking.id}
                        style={{
                          padding: '8px 16px',
                          background: '#f59e0b',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.2s',
                          opacity: processingBookingId === booking.id ? 0.7 : 1
                        }}
                      >
                        {processingBookingId === booking.id ? 'Processing...' : 'Pay Now'}
                      </button>
                      <button
                        onClick={() => handleCancelBooking(booking.ride_id, booking.id)}
                        style={{
                          padding: '8px 16px',
                          background: '#fee2e2',
                          color: '#991b1b',
                          border: '1px solid #fecaca',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                      >
                        Cancel Booking
                      </button>
                    </>
                  )}

                  {(booking.payment_status === 'paid' || booking.payment_status === 'held') && (
                    <>
                      <div style={{ fontSize: '12px', color: '#166534', fontWeight: '600' }}>
                        Your seat is confirmed. Payment of ₹{booking.payment_amount || 0} is held securely until ride completion.
                      </div>
                      {/* Track Ride button for active rides */}
                      {(booking.ride?.status === 'active' || booking.ride_status === 'started') && (
                        <button
                          onClick={() => handleTrackRide(booking)}
                          style={{
                            padding: '8px 16px',
                            background: '#2563eb',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '600',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
                          onMouseLeave={(e) => e.target.style.background = '#2563eb'}
                        >
                          📍 Track Ride
                        </button>
                      )}
                      <button
                        onClick={() => handleCancelBooking(booking.ride_id, booking.id)}
                        disabled={booking.ride_status === 'started' || booking.ride_status === 'completed' || booking.ride?.status === 'active' || booking.ride?.status === 'completed'}
                        style={{
                          padding: '8px 16px',
                          background: booking.ride_status === 'started' || booking.ride_status === 'completed' || booking.ride?.status === 'active' || booking.ride?.status === 'completed' ? '#f3f4f6' : '#fee2e2',
                          color: booking.ride_status === 'started' || booking.ride_status === 'completed' || booking.ride?.status === 'active' || booking.ride?.status === 'completed' ? '#9ca3af' : '#991b1b',
                          border: booking.ride_status === 'started' || booking.ride_status === 'completed' || booking.ride?.status === 'active' || booking.ride?.status === 'completed' ? '1px solid #e5e7eb' : '1px solid #fecaca',
                          borderRadius: '6px',
                          cursor: booking.ride_status === 'started' || booking.ride_status === 'completed' || booking.ride?.status === 'active' || booking.ride?.status === 'completed' ? 'not-allowed' : 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                      >
                        Cancel Booking
                      </button>
                    </>
                  )}

                  {(booking.ride_status === 'started' || booking.ride_status === 'in_progress') && (
                    <>
                      <button
                        onClick={() => handleTrackRide(booking)}
                        style={{
                          padding: '8px 16px',
                          background: '#2563eb',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
                        onMouseLeave={(e) => e.target.style.background = '#2563eb'}
                      >
                        📍 Track Live
                      </button>
                    </>
                  )}

                  {booking.ride_status === 'completed' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontSize: '12px', color: '#166534', fontWeight: '600' }}>✅ Ride completed</div>
                      {!booking.review_exists && (
                        <button
                          onClick={() => setReviewBooking(booking)}
                          style={{
                            padding: '6px 12px',
                            background: '#fbbf24',
                            color: '#92400e',
                            border: '1px solid #f59e0b',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontWeight: '600'
                          }}
                        >
                          ⭐ Leave Review
                        </button>
                      )}
                      {booking.review_exists && (
                        <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600' }}>
                          ⭐ {booking.review_rating}/5 reviewed
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Live Tracking Modal */}
      {trackingRide && (
        <TrackingModal
          rideId={trackingRide.rideId}
          driverName={trackingRide.driverName}
          ride={trackingRide.ride}
          onClose={handleCloseTracking}
        />
      )}

      {/* Review Modal */}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={handleCloseReview}
          onReviewSubmitted={handleReviewSubmitted}
        />
      )}
    </div>
  )
}

export default MyBookings
