import React, { useEffect, useMemo, useState } from 'react'
import { createDriver, getDrivers, createRide, getCurrentUser } from '../../api/axios'
import { SOUTH_INDIA_CITY_KEYS, getCityCoords } from '../../constants/southIndiaCities'

const OfferRide = () => {
  const [currentStep, setCurrentStep] = useState(1)
  const [verificationState, setVerificationState] = useState({
    loading: true,
    verified: true,
    role: ''
  })
  const [formData, setFormData] = useState({
    driverName: localStorage.getItem('rideway_user_name') || '',
    vehicleType: 'Sedan',
    pickupCity: '',
    dropoffCity: '',
    departureDate: '',
    departureTime: '',
    totalSeats: 4,
    fareEstimate: ''
  })
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState(null)
  const [errorMsg, setErrorMsg] = useState(null)

  const showVerificationPending =
    !verificationState.loading &&
    verificationState.role === 'driver' &&
    !verificationState.verified

  const cityOptions = useMemo(() => SOUTH_INDIA_CITY_KEYS, [])

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await getCurrentUser()
        const verified = user?.role !== 'driver' || Boolean(user?.driver_verified)
        setVerificationState({
          loading: false,
          verified,
          role: user?.role || ''
        })
      } catch {
        setVerificationState({ loading: false, verified: true, role: '' })
      }
    }

    fetchUser()
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'totalSeats' || name === 'fareEstimate' ? 
        (value ? parseFloat(value) : '') : value
    }))
  }

  const nextStep = () => {
    if (currentStep < 3) setCurrentStep(currentStep + 1)
  }

  const prevStep = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    setSuccessMsg(null)

    try {
      if (!formData.driverName || !phone || !formData.pickupCity || !formData.dropoffCity) {
        setErrorMsg('Please fill all required fields')
        setLoading(false)
        return
      }

      // Check if driver exists
      let driverId = null
      try {
        const drivers = await getDrivers()
        const existingDriver = drivers.find((d) => d.name === formData.driverName)
        if (existingDriver) {
          driverId = existingDriver.id
        }
      } catch (err) {
        console.warn('Could not check existing drivers')
      }

      // Create driver if doesn't exist
      if (!driverId) {
        try {
          const newDriver = await createDriver({
            name: formData.driverName,
            phone: phone,
            vehicle_type: formData.vehicleType
          })
          driverId = newDriver.id
        } catch (err) {
          console.warn('Driver creation not required, proceeding with ride creation')
        }
      }

      const pickupCoords = getCityCoords(formData.pickupCity)
      const dropoffCoords = getCityCoords(formData.dropoffCity)

      if (!pickupCoords || !dropoffCoords) {
        setErrorMsg('Please select pickup and dropoff from the city list')
        setLoading(false)
        return
      }

      // Create ride
      const departureDateTime = `${formData.departureDate}T${formData.departureTime}:00`
      const rideData = {
        driver_name: formData.driverName,
        pickup: formData.pickupCity,
        dropoff: formData.dropoffCity,
        pickup_lat: pickupCoords[0],
        pickup_lng: pickupCoords[1],
        dropoff_lat: dropoffCoords[0],
        dropoff_lng: dropoffCoords[1],
        total_seats: parseInt(formData.totalSeats),
        departure_time: departureDateTime,
        fare_estimate: formData.fareEstimate ? parseFloat(formData.fareEstimate) : null
      }

      const newRide = await createRide(rideData)
      
      setSuccessMsg({
        rideId: newRide.id,
        message: `Ride #${newRide.id} created successfully!`
      })

      // Store driver name
      localStorage.setItem('rideway_driver_name', formData.driverName)

      // Reset form
      setFormData({
        driverName: formData.driverName, // Keep driver name
        vehicleType: 'Sedan',
        pickupCity: '',
        dropoffCity: '',
        departureDate: '',
        departureTime: '',
        totalSeats: 4,
        fareEstimate: ''
      })
      setCurrentStep(1)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to create ride'
      setErrorMsg(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const renderStepIndicator = () => (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '32px' }}>
      {[1, 2, 3].map((step) => (
        <div key={step} style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: currentStep >= step ? '#2563eb' : '#e2e8f0',
            color: currentStep >= step ? 'white' : '#64748b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontWeight: '600',
            transition: 'all 0.3s'
          }}>
            {step}
          </div>
          {step < 3 && (
            <div style={{
              width: '60px',
              height: '2px',
              background: currentStep > step ? '#2563eb' : '#e2e8f0',
              margin: '0 8px',
              transition: 'background 0.3s'
            }} />
          )}
        </div>
      ))}
    </div>
  )

  const renderStep1 = () => (
    <div>
      <h3 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: '700', color: '#1f2937', textAlign: 'center' }}>
        Driver Information
      </h3>
      
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          Your Name *
        </label>
        <input
          type="text"
          name="driverName"
          value={formData.driverName}
          onChange={handleInputChange}
          placeholder="Enter your full name"
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#2563eb'}
          onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          Phone Number *
        </label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter your phone number"
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#2563eb'}
          onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
        />
      </div>

      <div style={{ marginBottom: '32px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          Vehicle Type
        </label>
        <select
          name="vehicleType"
          value={formData.vehicleType}
          onChange={handleInputChange}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            background: 'white',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#2563eb'}
          onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
        >
          <option value="Sedan">Sedan</option>
          <option value="SUV">SUV</option>
          <option value="Hatchback">Hatchback</option>
          <option value="Auto">Auto</option>
          <option value="Bike">Bike</option>
        </select>
      </div>

      <button
        onClick={nextStep}
        disabled={!formData.driverName || !phone}
        style={{
          width: '100%',
          padding: '14px',
          background: (!formData.driverName || !phone) ? '#9ca3af' : '#2563eb',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: (!formData.driverName || !phone) ? 'not-allowed' : 'pointer',
          transition: 'background 0.2s'
        }}
      >
        Next: Route Details
      </button>
    </div>
  )

  const renderStep2 = () => (
    <div>
      <h3 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: '700', color: '#1f2937', textAlign: 'center' }}>
        Route & Schedule
      </h3>
      
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          From *
        </label>
        <div style={{ position: 'relative' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" style={{ position: 'absolute', left: '12px', top: '14px' }}>
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <input
            type="text"
            name="pickupCity"
            value={formData.pickupCity}
            onChange={handleInputChange}
            placeholder="Pickup city"
            list="south-india-cities"
            style={{
              width: '100%',
              padding: '12px 16px 12px 44px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '16px',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          To *
        </label>
        <div style={{ position: 'relative' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ position: 'absolute', left: '12px', top: '14px' }}>
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <input
            type="text"
            name="dropoffCity"
            value={formData.dropoffCity}
            onChange={handleInputChange}
            placeholder="Dropoff city"
            list="south-india-cities"
            style={{
              width: '100%',
              padding: '12px 16px 12px 44px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '16px',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#ef4444'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
            Date *
          </label>
          <input
            type="date"
            name="departureDate"
            value={formData.departureDate}
            onChange={handleInputChange}
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '16px',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
            Time *
          </label>
          <input
            type="time"
            name="departureTime"
            value={formData.departureTime}
            onChange={handleInputChange}
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '16px',
              transition: 'border-color 0.2s',
              boxSizing: 'border-box'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
          />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          onClick={prevStep}
          style={{
            flex: 1,
            padding: '14px',
            background: '#f3f4f6',
            color: '#374151',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = '#e5e7eb'}
          onMouseLeave={(e) => e.target.style.background = '#f3f4f6'}
        >
          Back
        </button>
        <button
          onClick={nextStep}
          disabled={!formData.pickupCity || !formData.dropoffCity || !formData.departureDate || !formData.departureTime}
          style={{
            flex: 1,
            padding: '14px',
            background: (!formData.pickupCity || !formData.dropoffCity || !formData.departureDate || !formData.departureTime) ? '#9ca3af' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: (!formData.pickupCity || !formData.dropoffCity || !formData.departureDate || !formData.departureTime) ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s'
          }}
        >
          Next: Pricing
        </button>
      </div>
    </div>
  )

  const renderStep3 = () => (
    <div>
      <h3 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: '700', color: '#1f2937', textAlign: 'center' }}>
        Seats & Pricing
      </h3>
      
      <div style={{ marginBottom: '32px' }}>
        <label style={{ display: 'block', fontSize: '16px', fontWeight: '600', marginBottom: '16px', color: '#374151' }}>
          Available Seats: {formData.totalSeats}
        </label>
        <input
          type="range"
          name="totalSeats"
          min="1"
          max="8"
          value={formData.totalSeats}
          onChange={handleInputChange}
          style={{ width: '100%', height: '6px', borderRadius: '3px', background: '#e5e7eb', outline: 'none' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#6b7280', marginTop: '8px' }}>
          <span>1 seat</span>
          <span>8 seats</span>
        </div>
      </div>

      <div style={{ marginBottom: '32px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px', color: '#374151' }}>
          Fare per Passenger (₹)
        </label>
        <input
          type="number"
          name="fareEstimate"
          value={formData.fareEstimate}
          onChange={handleInputChange}
          placeholder="Enter fare amount"
          min="0"
          step="10"
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box'
          }}
          onFocus={(e) => e.target.style.borderColor = '#2563eb'}
          onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px' }}>
        <button
          onClick={prevStep}
          style={{
            flex: 1,
            padding: '14px',
            background: '#f3f4f6',
            color: '#374151',
            border: '2px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => e.target.style.background = '#e5e7eb'}
          onMouseLeave={(e) => e.target.style.background = '#f3f4f6'}
        >
          Back
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            flex: 1,
            padding: '14px',
            background: loading ? '#9ca3af' : '#16a34a',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s'
          }}
        >
          {loading ? 'Creating Ride...' : 'Offer Ride'}
        </button>
      </div>
    </div>
  )

  return (
    <div
      style={{
        maxWidth: '600px',
        margin: '0 auto',
        fontFamily: "'Inter', -apple-system, sans-serif",
        fontSize: '14px',
        color: '#374151',
        lineHeight: 1.6
      }}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '16px',
          padding: '40px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          border: '1px solid #e5e7eb'
        }}
      >
        <datalist id="south-india-cities">
          {cityOptions.map((city) => (
            <option key={city} value={city} />
          ))}
        </datalist>
        {showVerificationPending ? (
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 8px 20px rgba(15, 23, 42, 0.08)',
            border: '1px solid #e2e8f0',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>⏳</div>
            <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '700', color: '#0f172a' }}>
              Verification Pending
            </h2>
            <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '14px' }}>
              Complete your driver verification to start offering rides. We've opened the verification form — please fill it with your driving licence and vehicle details. Admin will review within 24 hours.
            </p>
            <button
              onClick={() => window.open('https://forms.gle/PK5XVcZ1KqeGuVNq5', '_blank', 'noopener,noreferrer')}
              style={{
                padding: '10px 18px',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Open Verification Form
            </button>
          </div>
        ) : (
          <>
            {renderStepIndicator()}
        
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

        {successMsg && (
          <div
            style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px',
              fontSize: '14px',
              border: '1px solid #bbf7d0'
            }}
          >
            {String(successMsg.message)}
          </div>
        )}

            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
          </>
        )}
      </div>
    </div>
  )
}

export default OfferRide
