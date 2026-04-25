import React, { useState, useEffect } from 'react'
import { getRides, bookRide } from '../api/axios'
import './RideList.css'

const RideList = ({ rides = null }) => {
  const [ridesData, setRidesData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [searchPickup, setSearchPickup] = useState('')
  const [searchDropoff, setSearchDropoff] = useState('')
  const [bookingModal, setBookingModal] = useState(null)
  const [userName, setUserName] = useState('')
  const [bookingStatus, setBookingStatus] = useState(null)
  const [bookingMessage, setBookingMessage] = useState('')

  // Fetch rides on mount if no props.rides
  useEffect(() => {
    if (!rides) {
      setLoading(true)
      getRides()
        .then(setRidesData)
        .catch((err) => setError('Failed to load rides'))
        .finally(() => setLoading(false))
    }
  }, [rides])

  // Watch props.rides and update ridesData
  useEffect(() => {
    if (rides) {
      setRidesData(rides)
    }
  }, [rides])

  const handleSearch = () => {
    setLoading(true)
    setError(null)
    getRides(searchPickup || null, searchDropoff || null)
      .then(setRidesData)
      .catch((err) => setError('Failed to load rides'))
      .finally(() => setLoading(false))
  }

  const handleClear = () => {
    setSearchPickup('')
    setSearchDropoff('')
    setLoading(true)
    setError(null)
    getRides()
      .then(setRidesData)
      .catch((err) => setError('Failed to load rides'))
      .finally(() => setLoading(false))
  }

  const handleOpenBookingModal = (ride) => {
    setBookingModal(ride)
    setUserName('')
    setBookingStatus(null)
    setBookingMessage('')
  }

  const handleConfirmBooking = () => {
    if (!userName.trim()) {
      setBookingStatus('error')
      setBookingMessage('Please enter your name')
      return
    }

    bookRide(bookingModal.id, {
      user_name: userName,
      pickup: bookingModal.pickup,
      dropoff: bookingModal.dropoff
    })
      .then((response) => {
        setBookingStatus('success')
        setBookingMessage('Booking confirmed!')
        // Update ridesData locally to reflect decreased available seats
        setRidesData((prevRides) =>
          prevRides.map((ride) =>
            ride.id === bookingModal.id
              ? { ...ride, available_seats: ride.available_seats - 1 }
              : ride
          )
        )
        setTimeout(() => {
          setBookingModal(null)
        }, 2000)
      })
      .catch((err) => {
        setBookingStatus('error')
        let errorMsg = 'Booking failed. Please try again.'
        if (err.response?.data?.detail) {
          errorMsg = typeof err.response.data.detail === 'string' 
            ? err.response.data.detail 
            : 'Booking failed. Please try again.'
        }
        setBookingMessage(errorMsg)
      })
  }

  const handleCloseBookingModal = () => {
    setBookingModal(null)
    setUserName('')
    setBookingStatus(null)
    setBookingMessage('')
  }

  const displayRides = rides ?? ridesData

  if (loading && displayRides.length === 0) {
    return <div className="rides-container" style={{ textAlign: 'center', padding: '40px' }}>Loading rides...</div>
  }

  return (
    <div className="rides-container">
      {/* Search Bar */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Pickup city"
          value={searchPickup}
          onChange={(e) => setSearchPickup(e.target.value)}
        />
        <input
          type="text"
          placeholder="Dropoff city"
          value={searchDropoff}
          onChange={(e) => setSearchDropoff(e.target.value)}
        />
        <button onClick={handleSearch}>Search</button>
        <button onClick={handleClear} className="clear-btn">Clear</button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* Rides Grid */}
      {displayRides.length > 0 ? (
        <div className="rides-grid">
          {displayRides.map((ride) => (
            <div key={ride.id} className="ride-card">
              <h2 className="ride-title">
                {ride.pickup} → {ride.dropoff}
              </h2>
              <p className="ride-info">Driver: {ride.driver_name}</p>
              <p className="ride-info">Departure: {ride.departure_time}</p>

              <div className="seats-row">
                {ride.available_seats > 0 ? (
                  <span className="seats-available">
                    {ride.available_seats} / {ride.total_seats} seats
                  </span>
                ) : (
                  <span className="fully-booked">FULLY BOOKED</span>
                )}
              </div>

              <p className="ride-fare">
                {ride.fare_estimate ? `₹${ride.fare_estimate}` : 'Fare: N/A'}
              </p>

              <button
                className="book-btn"
                disabled={ride.available_seats === 0}
                onClick={() => handleOpenBookingModal(ride)}
              >
                Book Ride
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">No rides found matching your search.</div>
      )}

      {/* Booking Modal */}
      {bookingModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Book a Ride</h3>
            <p className="modal-ride-info">
              {bookingModal.pickup} → {bookingModal.dropoff}
            </p>
            <p className="modal-driver-info">Driver: {bookingModal.driver_name}</p>

            <input
              type="text"
              placeholder="Your name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="modal-input"
            />

            {bookingMessage && (
              <div className={`booking-message ${bookingStatus}`}>
                {bookingMessage}
              </div>
            )}

            <div className="modal-buttons">
              <button
                className="confirm-btn"
                onClick={handleConfirmBooking}
                disabled={bookingStatus === 'success'}
              >
                Confirm Booking
              </button>
              <button
                className="cancel-btn"
                onClick={handleCloseBookingModal}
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

export default RideList
