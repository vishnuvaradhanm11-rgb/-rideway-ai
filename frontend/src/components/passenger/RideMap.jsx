import 'leaflet/dist/leaflet.css'

import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import { getRides, bookRide, getTrackingLocations } from '../../api/axios'
import { getCityCoords } from '../../constants/southIndiaCities'
import { formatDeparture } from '../../utils/timeUtils'

const originIcon = L.divIcon({
  html: `
    <div style="width:24px;height:24px;border-radius:50%;background:#16a34a;border:3px solid white;display:flex;align-items:center;justify-content:center;">
      <div style="width:10px;height:10px;border-radius:50%;background:white;"></div>
    </div>
  `,
  className: '',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
})

const liveOriginIcon = L.divIcon({
  html: `
    <style>
      @keyframes pulse-live {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }
      .live-origin-dot {
        animation: pulse-live 1.5s ease-in-out infinite;
      }
    </style>
    <div class="live-origin-dot" style="width:14px;height:14px;border-radius:50%;background:#ef4444;border:2px solid white;display:flex;align-items:center;justify-content:center;"></div>
  `,
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7]
})

const destinationIcon = L.divIcon({
  html: `
    <div style="width:24px;height:24px;border-radius:50%;background:#f97316;border:3px solid white;display:flex;align-items:center;justify-content:center;">
      <div style="width:10px;height:10px;transform:rotate(45deg);border-bottom:3px solid white;border-right:3px solid white;"></div>
    </div>
  `,
  className: '',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
})

// Calculate distance using Haversine formula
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

// Offset markers if they are too close (< 20km)
const getOffsetPosition = (lat, lng, offsetLat, offsetLng) => [
  lat + offsetLat,
  lng + offsetLng
]

// Component to fit map bounds to markers
const FitBounds = ({ rides }) => {
  const map = useMap()
  
  useEffect(() => {
    if (rides.length > 0) {
      const bounds = L.latLngBounds(
        rides
          .flatMap((ride) => [
            [ride.pickup_lat, ride.pickup_lng],
            [ride.dropoff_lat, ride.dropoff_lng]
          ])
          .filter((coord) => typeof coord[0] === 'number' && typeof coord[1] === 'number')
      )
      
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [40, 40] })
      }
    }
  }, [rides, map])
  
  return null
}

function MapController({ center, mapRef }) {
  const map = useMap()

  useEffect(() => {
    if (center) {
      map.setView(center, 12)
      mapRef.current = map
    }
  }, [center, map, mapRef])

  return null
}

const liveCarIcon = L.divIcon({
  html: '<div style="font-size:24px">🚗</div>',
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 15]
})

const userLocationIcon = L.divIcon({
  html: '<div style="font-size:24px">📍</div>',
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 15]
})

const RideMap = ({ onBookRide }) => {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [userLocation, setUserLocation] = useState(null)
  const [toastMessage, setToastMessage] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [minSeats, setMinSeats] = useState(0)
  const [liveDriverLocations, setLiveDriverLocations] = useState([])
  const mapRef = useRef(null)

  useEffect(() => {
    const fetchRides = async () => {
      try {
        setLoading(true)
        setError('')
        const data = await getRides()
        const eligible = (data || []).filter((ride) => ['scheduled', 'active'].includes(ride.status))
        setRides(eligible)
      } catch (err) {
        const errMsg = err?.message || String(err) || 'Failed to fetch rides'
        setError(errMsg)
        setRides([])
      } finally {
        setLoading(false)
      }
    }

    fetchRides()
    const intervalId = window.setInterval(fetchRides, 30000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    const shouldTrack = rides.some((ride) => ride.status === 'in_progress')
    let intervalId = null
    let active = true

    const fetchLocations = async () => {
      try {
        const data = await getTrackingLocations()
        if (!active) return
        setLiveDriverLocations(data.drivers || [])
      } catch (err) {
        console.warn('Live tracking fetch failed:', err)
      }
    }

    if (shouldTrack) {
      fetchLocations()
      intervalId = window.setInterval(fetchLocations, 5000)
    } else {
      setLiveDriverLocations([])
    }

    return () => {
      active = false
      if (intervalId) window.clearInterval(intervalId)
    }
  }, [rides])

  const lookupCoord = (value) => getCityCoords(value)
  const isValidCoord = (value) => typeof value === 'number' && !Number.isNaN(value)
  const hasPickup = (ride) => isValidCoord(ride.pickup_lat) && isValidCoord(ride.pickup_lng)
  const hasDropoff = (ride) => isValidCoord(ride.dropoff_lat) && isValidCoord(ride.dropoff_lng)
  const getAvailableSeats = (ride) => Number(ride.available_seats ?? ride.total_seats ?? 0)

  const ridesWithCoords = rides.map((ride) => {
    const pickupOverride = lookupCoord(ride.pickup)
    const dropoffOverride = lookupCoord(ride.dropoff)
    const next = {
      ...ride,
      pickup_lat: pickupOverride ? pickupOverride[0] : ride.pickup_lat,
      pickup_lng: pickupOverride ? pickupOverride[1] : ride.pickup_lng,
      dropoff_lat: dropoffOverride ? dropoffOverride[0] : ride.dropoff_lat,
      dropoff_lng: dropoffOverride ? dropoffOverride[1] : ride.dropoff_lng
    }

    if (!pickupOverride && !hasPickup(ride)) {
      console.log(`Unmapped pickup city: ${ride.pickup}`)
    }
    if (!dropoffOverride && !hasDropoff(ride)) {
      console.log(`Unmapped dropoff city: ${ride.dropoff}`)
    }

    return next
  })

  const effectiveMinSeats = Number(minSeats) || 0
  const filteredMapRides = ridesWithCoords.filter((ride) => {
    const seats = getAvailableSeats(ride)
    return hasPickup(ride) && hasDropoff(ride) && seats >= effectiveMinSeats
  })
  const listRides = ridesWithCoords.filter((ride) => !hasPickup(ride) || !hasDropoff(ride))
  const mapRides = filteredMapRides
  const totalAvailableSeats = filteredMapRides.reduce((sum, ride) => sum + getAvailableSeats(ride), 0)

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported in this browser')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        const center = [latitude, longitude]
        setUserLocation(center)

        if (mapRef.current) {
          mapRef.current.setView(center, 12)
        }
      },
      (err) => {
        console.error('Error getting location:', err)
        alert('Location access denied. Please allow location in browser settings.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }


  const wrapperStyle = {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    color: '#374151',
    lineHeight: 1.6,
  }

  const mapWrapperStyle = {
    position: 'relative',
    height: '520px',
    width: '100%',
    borderRadius: '12px',
    overflow: 'hidden',
  }

  const statsBarStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '24px',
    padding: '16px',
    background: 'white',
    borderRadius: '8px',
    marginTop: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
    alignItems: 'center',
    color: '#1f2937'
  }

  const locateButtonStyle = {
    position: 'absolute',
    top: '10px',
    right: '10px',
    zIndex: 1000,
    background: 'white',
    border: '2px solid #e5e7eb',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    cursor: 'pointer',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s'
  }

  const overlayStyle = {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%,-50%)',
    zIndex: 1000,
    background: 'white',
    padding: '20px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
  }

  const listHeaderStyle = {
    fontSize: '14px',
    fontWeight: '600',
    color: '#1f2937',
  }

  const listGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '12px',
  }

  const listCardStyle = {
    padding: '16px',
    borderRadius: '10px',
    border: '1px solid #e5e7eb',
    backgroundColor: 'white',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '14px',
  }

  const popupStyle = {
    fontSize: '14px',
    lineHeight: '1.4',
    maxWidth: '280px'
  }

  const popupTitleStyle = {
    fontSize: '16px',
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: '8px'
  }

  const popupInfoStyle = {
    marginBottom: '6px',
    color: '#374151'
  }

  const bookButtonStyle = {
    background: '#16a34a',
    color: 'white',
    border: 'none',
    padding: '10px 16px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    marginTop: '12px',
    width: '100%',
    transition: 'background 0.2s'
  }

  const handleBookRide = async (ride) => {
    setBookingError('')
    setToastMessage('')

    const userName = localStorage.getItem('rideway_user_name') || 'Guest'
    const passengerId = localStorage.getItem('rideway_user_id') || null

    if (!userName) {
      setBookingError('Please sign in before booking a ride.')
      return
    }

    try {
      const payload = {
        user_name: userName,
        pickup: ride.pickup,
        dropoff: ride.dropoff,
        seats: 1,
        passengerId
      }
      await bookRide(ride.id, payload)
      setRides((prev) =>
        prev.map((item) =>
          item.id === ride.id
            ? { ...item, available_seats: Math.max(0, (item.available_seats || 0) - 1) }
            : item
        )
      )
      setToastMessage('Booking confirmed!')
      window.setTimeout(() => setToastMessage(''), 3000)
    } catch (err) {
      const errMsg = err?.message || 'Booking failed. Please try again.'
      setBookingError(errMsg)
    }
  }

  return (
    <div style={wrapperStyle}>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>

      {error && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '13px',
          }}
        >
          {String(error)}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <label style={{ fontWeight: '600', color: '#1f2937' }}>Available seats:</label>
        <select
          value={minSeats}
          onChange={(e) => setMinSeats(Number(e.target.value))}
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid #d1d5db',
            background: 'white',
            color: '#111827',
            fontSize: '14px',
            cursor: 'pointer'
          }}
        >
          <option value={0}>Any</option>
          <option value={1}>1+</option>
          <option value={2}>2+</option>
          <option value={3}>3+</option>
        </select>
        {toastMessage && (
          <div style={{ color: '#166534', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '10px 14px' }}>
            {toastMessage}
          </div>
        )}
        {bookingError && (
          <div style={{ color: '#991b1b', background: '#fee2e2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px' }}>
            {bookingError}
          </div>
        )}
      </div>

      <div style={mapWrapperStyle}>
        <MapContainer
            center={[11.0168, 76.9558]}
            zoom={6}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom={true}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />

            <FitBounds rides={filteredMapRides} />
            <MapController center={userLocation} mapRef={mapRef} />
          {filteredMapRides.map((ride) => {
            const distance = calculateDistance(ride.pickup_lat, ride.pickup_lng, ride.dropoff_lat, ride.dropoff_lng)
            const isClose = distance < 20 // km
            
            // Offset markers if too close
            const pickupOffset = isClose ? getOffsetPosition(ride.pickup_lat, ride.pickup_lng, -0.002, 0) : [ride.pickup_lat, ride.pickup_lng]
            const dropoffOffset = isClose ? getOffsetPosition(ride.dropoff_lat, ride.dropoff_lng, 0.002, 0) : [ride.dropoff_lat, ride.dropoff_lng]
            
            // Calculate midpoint for arrow
            const midLat = (ride.pickup_lat + ride.dropoff_lat) / 2
            const midLng = (ride.pickup_lng + ride.dropoff_lng) / 2
            
            return (
              <div key={ride.id}>
                {hasPickup(ride) && (
                  <Marker
                    position={pickupOffset}
                    icon={ride.status === 'active' ? liveOriginIcon : originIcon}
                  >
                  <Popup>
                    <div style={popupStyle}>
                      <div style={popupTitleStyle}>
                        {ride.pickup} → {ride.dropoff}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Driver:</strong> {ride.driver_name}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Departure:</strong> {formatDeparture(ride.departure_time)}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Distance:</strong> ~{distance.toFixed(1)} km
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Est. Time:</strong> ~{Math.round(distance / 50 * 60)} min
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Price per seat:</strong> ₹{ride.fare_estimate}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Seats available:</strong> {getAvailableSeats(ride)}/{ride.total_seats}
                      </div>
                      <button
                        onClick={() => handleBookRide(ride)}
                        style={{
                          ...bookButtonStyle,
                          opacity: getAvailableSeats(ride) === 0 ? 0.6 : 1,
                          cursor: getAvailableSeats(ride) === 0 ? 'not-allowed' : 'pointer'
                        }}
                        disabled={getAvailableSeats(ride) === 0}
                        onMouseEnter={(e) => {
                          if (ride.available_seats > 0) e.target.style.background = '#15803d'
                        }}
                        onMouseLeave={(e) => {
                          if (ride.available_seats > 0) e.target.style.background = '#16a34a'
                        }}
                      >
                        {getAvailableSeats(ride) === 0 ? 'Fully Booked' : 'Book Now'}
                      </button>
                    </div>
                  </Popup>
                  </Marker>
                )}

                {hasDropoff(ride) && (
                  <Marker
                    position={dropoffOffset}
                    icon={destinationIcon}
                  >
                  <Popup>
                    <div style={popupStyle}>
                      <div style={popupTitleStyle}>Dropoff: {ride.dropoff}</div>
                      <div style={popupInfoStyle}>
                        <strong>Driver:</strong> {ride.driver_name}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Arrival:</strong> {formatDeparture(ride.departure_time)}
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Distance:</strong> ~{distance.toFixed(1)} km
                      </div>
                      <div style={popupInfoStyle}>
                        <strong>Est. Time:</strong> ~{Math.round(distance / 50 * 60)} min
                      </div>
                    </div>
                  </Popup>
                  </Marker>
                )}

                {hasPickup(ride) && hasDropoff(ride) && (
                  <>
                    {ride.status === 'active' ? (
                      <>
                        {/* Red solid line for live/active rides */}
                        <Polyline
                          positions={[[ride.pickup_lat, ride.pickup_lng], [ride.dropoff_lat, ride.dropoff_lng]]}
                          pathOptions={{ 
                            color: '#ef4444', 
                            weight: 3, 
                            opacity: 0.9
                          }}
                        />
                        {/* Car marker at driver's location */}
                        <Marker
                          position={[ride.pickup_lat, ride.pickup_lng]}
                          icon={L.divIcon({
                            html: '<div style="font-size:20px;animation: pulse 2s infinite;">🚗</div>',
                            className: '',
                            iconSize: [24, 24],
                            iconAnchor: [12, 12]
                          })}
                        />
                      </>
                    ) : (
                      /* Green dashed line for scheduled rides */
                      <Polyline
                        positions={[[ride.pickup_lat, ride.pickup_lng], [ride.dropoff_lat, ride.dropoff_lng]]}
                        pathOptions={{ 
                          color: '#16a34a', 
                          weight: 2, 
                          opacity: 0.7,
                          dashArray: '8, 5'
                        }}
                      />
                    )}
                    {/* Arrow marker at midpoint */}
                    <Marker
                      position={[midLat, midLng]}
                      icon={L.divIcon({
                        html: `<div style="font-size: 14px; color: ${ride.status === 'active' ? '#ef4444' : '#16a34a'};">▶</div>`,
                        className: '',
                        iconSize: [14, 14],
                        iconAnchor: [7, 7]
                      })}
                    />
                  </>
                )}
              </div>
            )
          })}

          {userLocation && (
            <>
              <Circle
                center={userLocation}
                radius={120}
                pathOptions={{ color: '#2563eb', fillColor: '#bfdbfe', fillOpacity: 0.35 }}
              />
              <Marker position={userLocation} icon={userLocationIcon}>
                <Popup>
                  <div style={popupStyle}>
                    <div style={{ ...popupTitleStyle, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z"/>
                        <circle cx="12" cy="10" r="2"/>
                      </svg>
                      Your Location
                    </div>
                  </div>
                </Popup>
              </Marker>
            </>
          )}

          {liveDriverLocations.map((driver) => {
            const latitude = driver.current_lat ?? driver.lat
            const longitude = driver.current_lng ?? driver.lng
            if (typeof latitude !== 'number' || typeof longitude !== 'number') return null

            return (
              <Marker
                key={`driver-${driver.driver_name}-${latitude}-${longitude}`}
                position={[latitude, longitude]}
                icon={liveCarIcon}
              >
                <Popup>
                  <div style={popupStyle}>
                    <div style={popupTitleStyle}>Driver {driver.driver_name} — Live Location</div>
                    <div style={popupInfoStyle}>Updated: {formatDeparture(driver.last_update || new Date().toISOString())}</div>
                  </div>
                </Popup>
              </Marker>
            )
          })}
        </MapContainer>

        {/* Map Legend */}
        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            zIndex: 1000,
            background: 'white',
            borderRadius: '8px',
            padding: '12px 16px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            fontSize: '12px',
            fontWeight: '500',
            color: '#374151'
          }}
        >
          <style>{`
            @keyframes legend-pulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.4; }
            }
            .legend-pulse-dot {
              animation: legend-pulse 1.5s ease-in-out infinite;
            }
          `}</style>
          <div style={{ marginBottom: '8px', fontWeight: '600', color: '#1f2937' }}>Legend</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <div className="legend-pulse-dot" style={{ width: '8px', height: '8px', background: '#ef4444', borderRadius: '50%' }}></div>
                <div style={{ width: '16px', height: '2px', background: '#ef4444' }}></div>
              </div>
              <span>Live Ride</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '24px', height: '2px', background: '#16a34a', backgroundImage: 'linear-gradient(to right, #16a34a 50%, transparent 50%)', backgroundSize: '8px 2px' }}></div>
              <span>Scheduled Ride</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleLocateMe}
          style={locateButtonStyle}
          onMouseEnter={(e) => {
            e.target.style.background = '#f3f4f6'
            e.target.style.borderColor = '#d1d5db'
          }}
          onMouseLeave={(e) => {
            e.target.style.background = 'white'
            e.target.style.borderColor = '#e5e7eb'
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          Locate Me
        </button>

        {!loading && filteredMapRides.length === 0 && (
          <div style={overlayStyle}>
            <div style={{ fontWeight: '600', color: '#1f2937', marginBottom: '8px' }}>No rides available for the selected seat filter.</div>
            <p style={{ margin: 0, color: '#64748b', fontSize: '14px' }}>Try a lower seat minimum or check back later.</p>
          </div>
        )}
      </div>

      <div style={statsBarStyle}>
        <div>{mapRides.length} rides on map</div>
        <div>{totalAvailableSeats} seats available</div>
        <div>Tap a marker to book</div>
      </div>

      <div>
        <div style={listHeaderStyle}>
          {listRides.length} unmapped rides
        </div>
        <div style={listGridStyle}>
          {listRides.map((ride) => (
            <div key={ride.id} style={listCardStyle}>
              <div>
                <div style={{ fontWeight: '600', marginBottom: '6px', color: '#1f2937' }}>
                  {ride.pickup} → {ride.dropoff}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                  Driver: {ride.driver_name}
                </div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Seats: {ride.available_seats}/{ride.total_seats}
                </div>
              </div>
              <button
                onClick={() => {
                  if (typeof onBookRide === 'function') {
                    onBookRide(ride)
                  } else {
                    handleBookRide(ride)
                  }
                }}
                style={{
                  background: '#2563eb',
                  color: 'white',
                  border: 'none',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  marginTop: '10px'
                }}
              >
                Book
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default RideMap
