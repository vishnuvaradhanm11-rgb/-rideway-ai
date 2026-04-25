import React, { useState } from 'react'
import { createRide } from '../api/axios'
import './OfferRide.css'

const OfferRide = () => {
  const [formData, setFormData] = useState({
    driver_name: '',
    pickup: '',
    dropoff: '',
    departure_time: '',
    total_seats: 1,
    fare_estimate: ''
  })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState(null)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    // Validation
    if (
      !formData.driver_name.trim() ||
      !formData.pickup.trim() ||
      !formData.dropoff.trim() ||
      !formData.departure_time.trim() ||
      !formData.total_seats
    ) {
      setError('Please fill all required fields')
      return
    }

    setError(null)
    setLoading(true)

    createRide({
      ...formData,
      total_seats: Number(formData.total_seats),
      fare_estimate: formData.fare_estimate ? Number(formData.fare_estimate) : null
    })
      .then((response) => {
        setSuccess(response)
        setFormData({
          driver_name: '',
          pickup: '',
          dropoff: '',
          departure_time: '',
          total_seats: 1,
          fare_estimate: ''
        })
      })
      .catch((err) => {
        setError(
          err.response?.data?.detail || 'Failed to create ride'
        )
      })
      .finally(() => {
        setLoading(false)
      })
  }

  return (
    <div className="offer-ride-container">
      <form onSubmit={handleSubmit} className="offer-ride-form">
        {success && (
          <div className="success-box">
            ✅ Ride created! Ride ID: {success.id}. Passengers can now book this ride.
          </div>
        )}

        {error && (
          <div className="error-box">
            {error}
          </div>
        )}

        <div className="form-group">
          <label>Driver Name*</label>
          <input
            type="text"
            name="driver_name"
            value={formData.driver_name}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Pickup City*</label>
          <input
            type="text"
            name="pickup"
            placeholder="e.g. Coimbatore"
            value={formData.pickup}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Dropoff City*</label>
          <input
            type="text"
            name="dropoff"
            placeholder="e.g. Chennai"
            value={formData.dropoff}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Departure Time*</label>
          <input
            type="datetime-local"
            name="departure_time"
            value={formData.departure_time}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Total Seats*</label>
          <input
            type="number"
            name="total_seats"
            min="1"
            max="8"
            value={formData.total_seats}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Fare Estimate ₹</label>
          <input
            type="number"
            name="fare_estimate"
            min="0"
            step="0.01"
            placeholder="Optional"
            value={formData.fare_estimate}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="submit-btn"
        >
          {loading ? 'Creating...' : 'Create Ride'}
        </button>

        <p className="form-tip">
          Tip: Use city names exactly as they appear (e.g. Coimbatore, Chennai, Salem) for best matching.
        </p>
      </form>
    </div>
  )
}

export default OfferRide
