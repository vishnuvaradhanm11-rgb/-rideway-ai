import React, { useState, useEffect } from 'react'
import axiosInstance, { getDriverRides, getDriverBookings, getDriverEarnings, deleteRide } from '../../api/axios'
import { formatDeparture } from '../../utils/timeUtils'

const parseDepartureTime = (raw) => {
  if (!raw) return null
  try {
    const normalized = raw.includes('T') ? raw : raw.replace(' ', 'T')
    const parsed = new Date(normalized)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  } catch {
    return null
  }
}

const MyRides = () => {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [actionLoading, setActionLoading] = useState(null)

  useEffect(() => {
    fetchRides(true)
    const interval = setInterval(() => fetchRides(false), 30000) // Poll every 30 seconds for real-time updates
    return () => clearInterval(interval)
  }, [])

  const fetchRides = async (showError) => {
    setLoading(true)
    try {
      const [myRides, myBookings, earningsSummary] = await Promise.all([
        getDriverRides(),
        getDriverBookings(),
        getDriverEarnings()
      ])
      const allPayments = earningsSummary?.payments || []

      // Enrich rides with bookings and earnings
      const enrichedRides = myRides.map((ride) => {
        const rideBookings = myBookings.filter((b) => b.ride_id === ride.id)
        const bookedSeats = Math.max((ride.total_seats || 0) - (ride.available_seats || 0), 0)
        const totalEarnings = bookedSeats * (ride.fare_estimate || 0)
        const passengers = rideBookings.map(b => ({ name: b.user_name, status: allPayments.find(p => p.booking_id === b.id)?.status || 'Not Paid' }))

        return { ...ride, bookings: rideBookings, earnings: totalEarnings, passengers, booked_seats: bookedSeats }
      })

      setRides(enrichedRides)
      if (showError) {
        setErrorMsg(null)
      }
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch rides'
      if (showError) {
        setErrorMsg(errMsg)
        setRides([])
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (rideId) => {
    const ride = rides.find(r => r.id === rideId)
    const hasBookings = ride && ride.passengers && ride.passengers.length > 0
    
    if (hasBookings) {
      const confirmed = window.confirm(
        'This ride has passenger bookings. Canceling will notify all passengers and process refunds. Are you sure?'
      )
      if (!confirmed) return
    } else {
      if (!window.confirm('Are you sure you want to delete this ride?')) return
    }

    try {
      await deleteRide(rideId)
      setRides((prev) => prev.filter((r) => r.id !== rideId))
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to delete ride'
      setErrorMsg(errMsg)
    }
  }

  const handleStartRide = async (rideId) => {
    setActionLoading(rideId)
    try {
      await axiosInstance.patch(`/api/rides/${rideId}/status`, { status: 'active' })
      setRides((prev) =>
        prev.map((r) =>
          r.id === rideId ? { ...r, status: 'active', actual_start_time: new Date().toISOString() } : r
        )
      )
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || 'Failed to start ride'
      setErrorMsg(errMsg)
    } finally {
      setActionLoading(null)
    }
  }

  const handleCompleteRide = async (rideId) => {
    if (!window.confirm('Complete this ride and release all payments?')) return

    setActionLoading(rideId)
    try {
      await axiosInstance.patch(`/api/rides/${rideId}/status`, { status: 'completed' })
      setRides((prev) =>
        prev.map((r) =>
          r.id === rideId ? { ...r, status: 'completed', actual_end_time: new Date().toISOString() } : r
        )
      )
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || 'Failed to complete ride'
      setErrorMsg(errMsg)
    } finally {
      setActionLoading(null)
    }
  }

  const handleCancelRide = async (rideId, passengerCount) => {
    const confirmed = window.confirm(
      `This will notify and refund ${passengerCount} passengers. Continue?`
    )
    if (!confirmed) return

    setActionLoading(rideId)
    try {
      await axiosInstance.patch(`/api/rides/${rideId}/status`, { status: 'cancelled' })
      setRides((prev) =>
        prev.map((r) =>
          r.id === rideId ? { ...r, status: 'cancelled' } : r
        )
      )
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || 'Failed to cancel ride'
      setErrorMsg(errMsg)
    } finally {
      setActionLoading(null)
    }
  }

  const getStatusBadge = (ride) => {
    const departureDate = parseDepartureTime(ride.departure_time)
    const hasDeparted = departureDate ? departureDate.getTime() < Date.now() : false

    if (hasDeparted && (ride.status === 'scheduled' || (ride.status === 'active' && !ride.actual_start_time))) {
      return { text: 'Departed - Not Started', color: '#f59e0b' }
    }
    if (ride.status === 'active') {
      return { text: 'Live', color: '#2563eb', pulse: true }
    }
    if (ride.status === 'completed') {
      return { text: 'Completed', color: '#64748b' }
    }
    if (ride.status === 'cancelled') {
      return { text: 'Cancelled', color: '#94a3b8' }
    }
    if (ride.available_seats === 0) {
      return { text: 'Fully Booked', color: '#ef4444' }
    }
    if (ride.available_seats < ride.total_seats * 0.3) {
      return { text: 'Partially Booked', color: '#f59e0b' }
    }
    return { text: 'Available', color: '#16a34a' }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading your rides...</p>
      </div>
    )
  }

  // Calculate summary stats
  const totalRidesOffered = rides.length
  const totalCompleted = rides.filter(r => r.status === 'completed').length
  const totalEarningsThisMonth = rides.reduce((sum, ride) => {
    if (ride.status === 'completed') {
      return sum + (ride.earnings || 0)
    }
    return sum
  }, 0)

  return (
    <div style={{ maxWidth: '1000px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      <style>{`
        @keyframes pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.7);
          }
          50% {
            box-shadow: 0 0 0 10px rgba(37, 99, 235, 0);
          }
        }
        .live-badge {
          animation: pulse 2s infinite;
        }
      `}</style>

      {/* Summary Card */}
      <div style={{
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        color: 'white',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <h2 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: '700' }}>This Month Summary</h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '16px'
        }}>
          <div>
            <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>Rides Offered</div>
            <div style={{ fontSize: '28px', fontWeight: '700' }}>{totalRidesOffered}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>Completed</div>
            <div style={{ fontSize: '28px', fontWeight: '700' }}>{totalCompleted}</div>
          </div>
          <div>
            <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>Total Earnings</div>
            <div style={{ fontSize: '28px', fontWeight: '700' }}>₹{totalEarningsThisMonth}</div>
          </div>
        </div>
        <div style={{ marginTop: '16px', fontSize: '12px', opacity: 0.85 }}>
          📊 Data updates automatically every 30 seconds
        </div>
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

      {rides.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>No rides offered yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '24px', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
          {rides.map((ride) => {
            const status = getStatusBadge(ride)
            const progressPercent = ride.total_seats ? ((ride.total_seats - ride.available_seats) / ride.total_seats) * 100 : 0
            const earningsLabel = ride.status === 'completed' ? 'Confirmed Earnings' : 'Projected Earnings'

            return (
              <div
                key={ride.id}
                style={{
                  background: 'white',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.07)',
                  border: '1px solid #e2e8f0',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Status Badge */}
                <div style={{ position: 'absolute', top: '16px', right: '16px' }}>
                  <span
                    className={status.pulse ? 'live-badge' : ''}
                    style={{
                      background: status.color,
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      display: 'inline-block'
                    }}
                  >
                    {status.text}
                  </span>
                </div>

                {/* Route Header */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#16a34a' }}></div>
                    <span style={{ fontSize: '17px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>{ride.pickup}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                      <path d="M5 12h14"/>
                      <path d="M12 5l7 7-7 7"/>
                    </svg>
                    <span style={{ fontSize: '17px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>{ride.dropoff}</span>
                    <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444' }}></div>
                  </div>
                  <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                    {formatDeparture(ride.departure_time)}
                  </p>
                </div>

                {/* Stats Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Seats</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: '800', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
                      {ride.available_seats}/{ride.total_seats}
                    </p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Fare</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: '800', color: '#16a34a', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
                      ₹{ride.fare_estimate || 'N/A'}
                    </p>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{earningsLabel}</p>
                    <p style={{ margin: 0, fontSize: '32px', fontWeight: '800', color: '#2563eb', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
                      ₹{ride.earnings || 0}
                    </p>
                  </div>
                </div>

                {/* Seats Progress */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px' }}>
                    <span style={{ color: '#64748b' }}>Booking Progress</span>
                    <span style={{ color: '#1f2937', fontWeight: '500' }}>{Math.round(progressPercent)}%</span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: '8px',
                      background: '#e2e8f0',
                      borderRadius: '4px',
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      style={{
                        width: `${progressPercent}%`,
                        height: '100%',
                        background: status.color,
                        transition: 'width 0.3s ease'
                      }}
                    />
                  </div>
                </div>

                {/* Passengers */}
                {ride.passengers && ride.passengers.length > 0 && (
                  <div style={{ marginBottom: '20px' }}>
                    <p style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                      Passengers ({ride.passengers.length})
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {ride.passengers.slice(0, 5).map((passenger, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f1f5f9', padding: '6px 10px', borderRadius: '20px' }}>
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#60a5fa',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            {passenger.name.charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontSize: '12px', color: '#475569', fontWeight: '500' }}>{passenger.name}</span>
                          <span style={{
                            fontSize: '10px',
                            padding: '2px 6px',
                            borderRadius: '10px',
                            background: passenger.status === 'released' ? '#dcfce7' : passenger.status === 'held' ? '#fef3c7' : '#f3f4f6',
                            color: passenger.status === 'released' ? '#166534' : passenger.status === 'held' ? '#92400e' : '#64748b',
                            fontWeight: '500'
                          }}>
                            {passenger.status === 'released' ? 'Paid' : passenger.status === 'held' ? 'Held' : 'Pending'}
                          </span>
                        </div>
                      ))}
                      {ride.passengers.length > 5 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '24px', height: '24px', borderRadius: '50%', background: '#e2e8f0', fontSize: '12px', color: '#64748b', fontWeight: '600' }}>
                          +{ride.passengers.length - 5}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '12px' }}>
                  {ride.status === 'scheduled' && (
                    <>
                      <button
                        onClick={() => handleStartRide(ride.id)}
                        disabled={actionLoading === ride.id}
                        style={{
                          flex: 1,
                          padding: '10px 16px',
                          background: '#22c55e',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: actionLoading === ride.id ? 'not-allowed' : 'pointer',
                          fontSize: '14px',
                          fontWeight: '600',
                          transition: 'all 0.2s',
                          opacity: actionLoading === ride.id ? 0.7 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (actionLoading !== ride.id) e.target.style.background = '#16a34a'
                        }}
                        onMouseLeave={(e) => {
                          if (actionLoading !== ride.id) e.target.style.background = '#22c55e'
                        }}
                      >
                        {actionLoading === ride.id ? 'Starting...' : '▶ Start Ride'}
                      </button>
                      {ride.passengers && ride.passengers.length > 0 ? (
                        <button
                          onClick={() => handleCancelRide(ride.id, ride.passengers.length)}
                          disabled={actionLoading === ride.id}
                          style={{
                            flex: 1,
                            padding: '10px 16px',
                            background: '#f97316',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: actionLoading === ride.id ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            fontWeight: '600',
                            transition: 'all 0.2s',
                            opacity: actionLoading === ride.id ? 0.7 : 1
                          }}
                          onMouseEnter={(e) => {
                            if (actionLoading !== ride.id) e.target.style.background = '#ea580c'
                          }}
                          onMouseLeave={(e) => {
                            if (actionLoading !== ride.id) e.target.style.background = '#f97316'
                          }}
                        >
                          Cancel Ride
                        </button>
                      ) : (
                        <button
                          onClick={() => handleDelete(ride.id)}
                          disabled={actionLoading === ride.id}
                          style={{
                            flex: 1,
                            padding: '10px 16px',
                            background: '#fee2e2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                            borderRadius: '8px',
                            cursor: actionLoading === ride.id ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            fontWeight: '600',
                            transition: 'all 0.2s',
                            opacity: actionLoading === ride.id ? 0.7 : 1
                          }}
                          onMouseEnter={(e) => {
                            if (actionLoading !== ride.id) e.target.style.background = '#fecaca'
                          }}
                          onMouseLeave={(e) => {
                            if (actionLoading !== ride.id) e.target.style.background = '#fee2e2'
                          }}
                        >
                          Delete Ride
                        </button>
                      )}
                    </>
                  )}
                  
                  {ride.status === 'active' && (
                    <>
                      <button
                        onClick={() => handleCompleteRide(ride.id)}
                        disabled={actionLoading === ride.id}
                        style={{
                          flex: 1,
                          padding: '10px 16px',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          cursor: actionLoading === ride.id ? 'not-allowed' : 'pointer',
                          fontSize: '14px',
                          fontWeight: '600',
                          transition: 'all 0.2s',
                          opacity: actionLoading === ride.id ? 0.7 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (actionLoading !== ride.id) e.target.style.background = '#dc2626'
                        }}
                        onMouseLeave={(e) => {
                          if (actionLoading !== ride.id) e.target.style.background = '#ef4444'
                        }}
                      >
                        {actionLoading === ride.id ? 'Completing...' : '⏹ End Ride'}
                      </button>
                    </>
                  )}
                  
                  {ride.status === 'completed' && (
                    <div style={{
                      flex: 1,
                      padding: '10px 16px',
                      background: '#f1f5f9',
                      color: '#64748b',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}>
                      ✓ Completed
                    </div>
                  )}
                  {ride.status === 'cancelled' && (
                    <div style={{
                      flex: 1,
                      padding: '10px 16px',
                      background: '#f1f5f9',
                      color: '#64748b',
                      borderRadius: '8px',
                      textAlign: 'center',
                      fontSize: '14px',
                      fontWeight: '600'
                    }}>
                      Cancelled
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default MyRides
