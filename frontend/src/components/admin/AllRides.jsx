import React, { useState, useEffect } from 'react'
import axiosInstance, { getRides, deleteRide } from '../../api/axios'
import { formatDeparture } from '../../utils/timeUtils'

const AllRides = () => {
  const [rides, setRides] = useState([])
  const [filteredRides, setFilteredRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('id')
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelLoading, setCancelLoading] = useState(false)

  useEffect(() => {
    fetchRides()
  }, [])

  useEffect(() => {
    filterAndSort()
  }, [rides, searchTerm, sortBy])

  const fetchRides = async () => {
    setLoading(true)
    try {
      const data = await getRides()
      setRides(data)
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch rides'
      setErrorMsg(errMsg)
      setRides([])
    } finally {
      setLoading(false)
    }
  }

  const filterAndSort = () => {
    let filtered = rides

    if (searchTerm) {
      filtered = filtered.filter(
        (ride) =>
          ride.driver_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ride.pickup.toLowerCase().includes(searchTerm.toLowerCase()) ||
          ride.dropoff.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (sortBy === 'id') {
      filtered.sort((a, b) => b.id - a.id)
    } else if (sortBy === 'fare') {
      filtered.sort((a, b) => (b.fare_estimate || 0) - (a.fare_estimate || 0))
    } else if (sortBy === 'seats') {
      filtered.sort((a, b) => b.available_seats - a.available_seats)
    }

    setFilteredRides(filtered)
  }

  const handleDelete = async (rideId) => {
    if (!window.confirm('Are you sure you want to delete this ride?')) return

    try {
      await deleteRide(rideId)
      setRides((prev) => prev.filter((r) => r.id !== rideId))
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to delete ride'
      setErrorMsg(errMsg)
    }
  }

  const handleCancelRide = async () => {
    if (!cancelTarget) return
    setCancelLoading(true)
    try {
      await axiosInstance.patch(`/api/admin/rides/${cancelTarget.id}/cancel`, {
        reason: cancelReason || null
      })
      setRides((prev) =>
        prev.map((ride) =>
          ride.id === cancelTarget.id ? { ...ride, status: 'cancelled' } : ride
        )
      )
      setCancelTarget(null)
      setCancelReason('')
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to cancel ride'
      setErrorMsg(errMsg)
    } finally {
      setCancelLoading(false)
    }
  }

  const statusBadgeStyle = (status) => {
    if (status === 'completed') {
      return { background: '#dcfce7', color: '#166534' }
    }
    if (status === 'cancelled') {
      return { background: '#f1f5f9', color: '#64748b' }
    }
    if (status === 'active') {
      return { background: '#dbeafe', color: '#1d4ed8' }
    }
    return { background: '#fef3c7', color: '#92400e' }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading rides...</p>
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
            marginBottom: '16px',
            fontSize: '14px'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {cancelTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '14px',
            padding: '24px',
            width: '90%',
            maxWidth: '420px',
            boxShadow: '0 18px 30px rgba(15, 23, 42, 0.2)'
          }}>
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>
              Cancel Ride #{cancelTarget.id}?
            </h3>
            <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '14px' }}>
              Reason for cancellation (optional)
            </p>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation (optional)"
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                resize: 'none',
                fontSize: '13px'
              }}
            />
            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <button
                onClick={() => {
                  setCancelTarget(null)
                  setCancelReason('')
                }}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  color: '#475569',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Keep Ride
              </button>
              <button
                onClick={handleCancelRide}
                disabled={cancelLoading}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #dc2626',
                  background: cancelLoading ? '#fee2e2' : 'white',
                  color: '#dc2626',
                  fontWeight: '600',
                  cursor: cancelLoading ? 'not-allowed' : 'pointer'
                }}
              >
                {cancelLoading ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter/Search Bar */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <input
          type="text"
          placeholder="Search by driver, pickup, or dropoff..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            flex: 1,
            minWidth: '200px',
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px',
            background: 'white'
          }}
        >
          <option value="id">Sort by Latest</option>
          <option value="fare">Sort by Fare (High to Low)</option>
          <option value="seats">Sort by Available Seats</option>
        </select>
      </div>

      {/* Rides Table */}
      {filteredRides.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>No rides found.</p>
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
                  ID
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Driver
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Route
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Seats
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Fare
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Rating
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Departure
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRides.map((ride, idx) => (
                <tr
                  key={ride.id}
                  style={{
                    borderBottom: idx < filteredRides.length - 1 ? '1px solid #e2e8f0' : 'none',
                    background: idx % 2 === 0 ? 'white' : '#f8fafc'
                  }}
                >
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    #{ride.id}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {ride.driver_name}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {ride.pickup} → {ride.dropoff}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {ride.available_seats} / {ride.total_seats}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Poppins', -apple-system, sans-serif", fontSize: '14px', fontWeight: '700', color: '#16a34a' }}>
                    ₹{ride.fare_estimate || 'N/A'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {ride.avg_rating ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ color: '#fbbf24' }}>★</span>
                        <span>{ride.avg_rating} ({ride.review_count})</span>
                      </div>
                    ) : (
                      <span style={{ color: '#9ca3af' }}>No reviews</span>
                    )}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {formatDeparture(ride.departure_time)}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        ...statusBadgeStyle(ride.status)
                      }}>
                        {ride.status || 'scheduled'}
                      </span>
                      {ride.status !== 'completed' && ride.status !== 'cancelled' && (
                        <button
                          onClick={() => {
                            setCancelTarget({ id: ride.id })
                            setCancelReason('')
                          }}
                          style={{
                            padding: '6px 12px',
                            background: 'white',
                            color: '#dc2626',
                            border: '1px solid #dc2626',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontWeight: '700'
                          }}
                        >
                          Cancel Ride
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(ride.id)}
                        style={{
                          padding: '6px 12px',
                          background: '#fee2e2',
                          color: '#991b1b',
                          border: '1px solid #fecaca',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '11px',
                          fontWeight: '600',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.background = '#fecaca'
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.background = '#fee2e2'
                        }}
                      >
                        Delete
                      </button>
                    </div>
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

export default AllRides
