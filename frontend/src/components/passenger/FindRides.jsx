import React, { useState, useEffect } from 'react'
import { getRides, bookRide } from '../../api/axios'
import { SOUTH_INDIA_CITY_KEYS } from '../../constants/southIndiaCities'
import { formatDeparture } from '../../utils/timeUtils'

// Add CSS for pulsing LIVE badge animation
const addPulseAnimation = () => {
  const style = document.createElement('style')
  style.textContent = `
    @keyframes pulse-live {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
    .live-badge {
      animation: pulse-live 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }
  `
  if (!document.getElementById('pulse-animation')) {
    style.id = 'pulse-animation'
    document.head.appendChild(style)
  }
}

const FindRides = () => {
  const [rides, setRides] = useState([])
  const [filteredRides, setFilteredRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [pickup, setPickup] = useState('')
  const [dropoff, setDropoff] = useState('')
  const [vehicleType, setVehicleType] = useState('')
  const [bookingModal, setBookingModal] = useState(null)
  const [passengerName, setPassengerName] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingMsg, setBookingMsg] = useState('')

  useEffect(() => {
    addPulseAnimation()
    fetchRides()
  }, [])

  const fetchRides = async () => {
    setLoading(true)
    try {
      const data = await getRides()
      setRides(data)
      setFilteredRides(data.filter((r) => r.status !== 'completed'))
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch rides'
      setErrorMsg(errMsg)
      setRides([])
      setFilteredRides([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    let filtered = rides.filter((r) => r.status !== 'completed')
    if (pickup) {
      filtered = filtered.filter((r) =>
        r.pickup.toLowerCase().includes(pickup.toLowerCase())
      )
    }
    if (dropoff) {
      filtered = filtered.filter((r) =>
        r.dropoff.toLowerCase().includes(dropoff.toLowerCase())
      )
    }
    if (vehicleType) {
      filtered = filtered.filter((r) =>
        r.vehicle_type?.toLowerCase() === vehicleType.toLowerCase()
      )
    }
    setFilteredRides(filtered)
  }

  const handleClear = () => {
    setPickup('')
    setDropoff('')
    setVehicleType('')
    setFilteredRides(rides.filter((r) => r.status !== 'completed'))
  }

  const openBookingModal = (ride) => {
    setBookingModal(ride)
    setPassengerName('')
    setBookingMsg('')
  }

  const handleConfirmBooking = async () => {
    if (!passengerName.trim()) {
      setBookingMsg('Please enter your name')
      return
    }

    setBookingLoading(true)
    try {
      await bookRide(bookingModal.id, {
        user_name: passengerName,
        pickup: bookingModal.pickup,
        dropoff: bookingModal.dropoff
      })

      // Save passenger name
      localStorage.setItem('rideway_passenger_name', passengerName)

      // Update rides
      setRides((prev) =>
        prev.map((r) =>
          r.id === bookingModal.id
            ? { ...r, available_seats: r.available_seats - 1 }
            : r
        )
      )

      setBookingMsg('✓ Booking confirmed!')
      setTimeout(() => {
        setBookingModal(null)
        fetchRides() // Refresh rides
      }, 2000)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Booking failed'
      setBookingMsg(String(errMsg))
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading available rides...</p>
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
            padding: '16px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '14px',
            border: '1px solid #fecaca',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <p style={{ margin: '0 0 8px 0', fontWeight: '600' }}>Network Error</p>
            <p style={{ margin: 0, fontSize: '13px' }}>{String(errorMsg)}</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', marginLeft: '16px', flexShrink: 0 }}>
            <button
              onClick={fetchRides}
              style={{
                padding: '8px 16px',
                background: '#991b1b',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#7c1d1d'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = '#991b1b'
              }}
            >
              Retry
            </button>
            <button
              onClick={() => setErrorMsg(null)}
              style={{
                padding: '8px 16px',
                background: 'rgba(156, 27, 27, 0.2)',
                color: '#991b1b',
                border: '1px solid #fecaca',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(156, 27, 27, 0.3)'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(156, 27, 27, 0.2)'
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '24px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ flex: 1, minWidth: '150px' }}>
          <input
            type="text"
            placeholder="Pickup city"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            list="south-india-cities"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          />
          <datalist id="south-india-cities">
            {SOUTH_INDIA_CITY_KEYS.map(city => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>
        <div style={{ flex: 1, minWidth: '150px' }}>
          <input
            type="text"
            placeholder="Dropoff city"
            value={dropoff}
            onChange={(e) => setDropoff(e.target.value)}
            list="south-india-cities"
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          />
        </div>
        <select
          value={vehicleType}
          onChange={(e) => setVehicleType(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px',
            minWidth: '120px'
          }}
        >
          <option value="">Any Vehicle</option>
          <option value="Car">Car</option>
          <option value="SUV">SUV</option>
          <option value="Van">Van</option>
          <option value="Auto">Auto</option>
          <option value="Bike">Bike</option>
        </select>
        <button
          onClick={handleSearch}
          style={{
            padding: '10px 20px',
            background: '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.target.style.background = '#15803d'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = '#16a34a'
          }}
        >
          Search
        </button>
        <button
          onClick={handleClear}
          style={{
            padding: '10px 20px',
            background: '#f1f5f9',
            border: '1px solid #e2e8f0',
            color: '#64748b',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'all 0.2s'
          }}
        >
          Clear
        </button>
      </div>

      {/* Rides Grid */}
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
          <p style={{ color: '#64748b' }}>No rides found. Try different search criteria.</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '16px'
          }}
        >
          {filteredRides.map((ride) => {
            const availabilityPercent = (ride.available_seats / ride.total_seats) * 100
            const isLowSeats = availabilityPercent < 20
            const isLiveRide = ride.status === 'active'

            return (
              <div
                key={ride.id}
                style={{
                  background: isLiveRide ? 'rgba(239, 68, 68, 0.02)' : 'white',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  border: isLiveRide ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid #e2e8f0',
                  borderLeft: isLiveRide ? '3px solid #ef4444' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  position: 'relative'
                }}
              >
                {/* Route Header with Live Badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <h3
                    style={{
                      margin: '0 0 8px 0',
                      fontFamily: "'Poppins', -apple-system, sans-serif",
                      fontSize: '18px',
                      fontWeight: '700',
                      color: '#111827'
                    }}
                  >
                    {ride.pickup} → {ride.dropoff}
                  </h3>
                  {isLiveRide && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '2px 8px',
                        background: '#ef4444',
                        color: 'white',
                        borderRadius: '99px',
                        fontSize: '10px',
                        fontWeight: '700',
                        whiteSpace: 'nowrap',
                        position: 'absolute',
                        top: '16px',
                        right: '20px',
                        animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                      }}
                    >
                      <span style={{ display: 'inline-block', width: '6px', height: '6px', background: 'white', borderRadius: '50%' }}></span>
                      LIVE
                    </div>
                  )}
                </div>

                {/* Driver Chip */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '14px'
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: '#2563eb',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 'bold'
                    }}
                  >
                    {ride.driver_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '11px',
                        color: '#9ca3af',
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase'
                      }}
                    >
                      Driver
                    </p>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                      {ride.driver_name}
                    </p>
                  </div>
                  <div
                    style={{
                      marginLeft: 'auto',
                      padding: '4px 8px',
                      background: '#f3f4f6',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#374151'
                    }}
                  >
                    {ride.vehicle_type || 'Car'}
                  </div>
                </div>

                {/* Live Ride Message */}
                {isLiveRide && (
                  <p style={{ margin: '0', fontSize: '11px', color: '#ef4444', fontStyle: 'italic' }}>
                    Ride is currently in progress — board at origin point
                  </p>
                )}

                {/* Departure Time */}
                <div>
                  <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>Departure</p>
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                    {formatDeparture(ride.departure_time)}
                  </p>
                </div>

                {/* Seats Progress */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      marginBottom: '6px'
                    }}
                  >
                    <span style={{ color: '#64748b' }}>Availability</span>
                    <span style={{ fontWeight: '600', color: isLowSeats ? '#ef4444' : '#16a34a' }}>
                      {ride.available_seats} / {ride.total_seats}
                    </span>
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
                        width: `${availabilityPercent}%`,
                        height: '100%',
                        background: isLowSeats ? '#ef4444' : '#16a34a',
                        transition: 'width 0.3s'
                      }}
                    />
                  </div>
                </div>

                {/* Fare */}
                <div
                  style={{
                    fontFamily: "'Poppins', -apple-system, sans-serif",
                    fontSize: '22px',
                    fontWeight: '800',
                    color: '#16a34a'
                  }}
                >
                  ₹{ride.fare_estimate || 'N/A'}
                </div>

                {/* Book Button */}
                <button
                  onClick={() => openBookingModal(ride)}
                  disabled={ride.available_seats === 0}
                  style={{
                    padding: '12px',
                    background: ride.available_seats === 0 ? '#9ca3af' : (isLiveRide ? 'linear-gradient(135deg, #2563eb, #3b82f6)' : 'linear-gradient(135deg, #16a34a, #22c55e)'),
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: ride.available_seats === 0 ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    fontSize: '15px',
                    fontFamily: "'Inter', -apple-system, sans-serif",
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (ride.available_seats > 0) {
                      e.target.style.opacity = '0.9'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (ride.available_seats > 0) {
                      e.target.style.opacity = '1'
                    }
                  }}
                >
                  {ride.available_seats === 0 ? 'Fully Booked' : (isLiveRide ? 'Board Ride' : 'Book Now')}
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Booking Modal */}
      {bookingModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setBookingModal(null)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '400px',
              width: '90%',
              boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ margin: '0 0 16px 0', fontSize: '20px', color: '#1f2937' }}>
              Book Ride
            </h2>

            <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '6px', marginBottom: '16px' }}>
              <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#64748b' }}>Route</p>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#1f2937' }}>
                {bookingModal.pickup} → {bookingModal.dropoff}
              </p>
              <p style={{ margin: '8px 0 0 0', fontSize: '12px', color: '#64748b' }}>Driver: {bookingModal.driver_name}</p>
            </div>

            <input
              type="text"
              placeholder="Your name"
              value={passengerName}
              onChange={(e) => setPassengerName(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                fontSize: '14px',
                marginBottom: '16px',
                boxSizing: 'border-box'
              }}
            />

            {bookingMsg && (
              <div
                style={{
                  padding: '10px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  background: bookingMsg.includes('✓') ? '#dcfce7' : '#fee2e2',
                  color: bookingMsg.includes('✓') ? '#166534' : '#991b1b'
                }}
              >
                {String(bookingMsg)}
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={handleConfirmBooking}
                disabled={bookingLoading}
                style={{
                  flex: 1,
                  padding: '10px',
                  background: bookingLoading ? '#9ca3af' : '#16a34a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: bookingLoading ? 'not-allowed' : 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                {bookingLoading ? 'Booking...' : 'Confirm Booking'}
              </button>
              <button
                onClick={() => setBookingModal(null)}
                style={{
                  flex: 1,
                  padding: '10px',
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  color: '#64748b',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default FindRides
