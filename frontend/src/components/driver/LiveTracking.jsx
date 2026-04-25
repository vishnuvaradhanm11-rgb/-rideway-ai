import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import { useState, useEffect, useRef } from 'react'
import { getDriverSummary } from '../../api/axios'

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
})

const LiveTracking = () => {
  const [driverName, setDriverName] = useState('')

  const [isTracking, setIsTracking] = useState(false)
  const [currentPosition, setCurrentPosition] = useState(null)
  const [locationHistory, setLocationHistory] = useState([])
  const [accuracy, setAccuracy] = useState(null)
  const [error, setError] = useState('')
  const [lastUpdate, setLastUpdate] = useState(null)

  const wsConnection = useRef(null)
  const watchId = useRef(null)

  const startTracking = () => {
    // Check geolocation availability
    if (!navigator.geolocation) {
      setError('GPS not supported in this browser')
      return
    }

    const token = localStorage.getItem('rideway_token')
    if (!token) {
      setError('Missing auth token. Please sign in again.')
      return
    }

    setError('')

    // Create WebSocket connection
    try {
      wsConnection.current = new WebSocket(`ws://localhost:8000/tracking/driver/token/${token}`)

      wsConnection.current.onopen = () => {
        console.log('WebSocket connected')
        setIsTracking(true)

        // Start watching position
        watchId.current = navigator.geolocation.watchPosition(
          (position) => {
            const { latitude: lat, longitude: lng, accuracy: acc } = position.coords
            const timestamp = new Date().toISOString()

            setCurrentPosition({ lat, lng })
            setAccuracy(acc)
            setLastUpdate(timestamp)

            // Keep last 50 positions
            setLocationHistory((prev) => [
              ...prev.slice(-49),
              { lat, lng, timestamp },
            ])

            // Send to server
            if (wsConnection.current && wsConnection.current.readyState === WebSocket.OPEN) {
              wsConnection.current.send(
                JSON.stringify({
                  lat,
                  lng,
                  accuracy: acc,
                  timestamp,
                })
              )
            }
          },
          (err) => {
            setError(`GPS error: ${err.message}`)
          },
          {
            enableHighAccuracy: true,
            maximumAge: 5000,
            timeout: 10000,
          }
        )
      }

      wsConnection.current.onerror = () => {
        setError('WebSocket connection failed')
        setIsTracking(false)
      }

      wsConnection.current.onclose = () => {
        console.log('WebSocket closed')
        setIsTracking(false)
      }
    } catch (err) {
      setError('Failed to establish connection')
    }
  }

  const stopTracking = () => {
    // Stop GPS tracking
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current)
      watchId.current = null
    }

    // Close WebSocket
    if (wsConnection.current && wsConnection.current.readyState === WebSocket.OPEN) {
      wsConnection.current.close()
    }

    setIsTracking(false)
    setError('')
  }

  // Load driver context once
  useEffect(() => {
    let mounted = true
    const fetchSummary = async () => {
      try {
        const summary = await getDriverSummary()
        if (mounted) {
          setDriverName(summary?.driver_name || '')
          setError('')
        }
      } catch (err) {
        const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to load driver profile'
        if (mounted) {
          setError(errMsg)
        }
      }
    }

    fetchSummary()
    return () => {
      mounted = false
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current)
      }
      if (wsConnection.current && wsConnection.current.readyState === WebSocket.OPEN) {
        wsConnection.current.close()
      }
    }
  }, [])

  const getAccuracyColor = (acc) => {
    if (acc < 20) return '#16a34a' // Green
    if (acc < 50) return '#f59e0b' // Amber
    return '#ef4444' // Red
  }

  const getAccuracyLabel = (acc) => {
    if (acc < 20) return 'Excellent'
    if (acc < 50) return 'Good'
    if (acc < 100) return 'Fair'
    return 'Poor'
  }

  const getRelativeTime = (timestamp) => {
    if (!timestamp) return 'Never'
    const date = new Date(timestamp)
    const now = new Date()
    const seconds = Math.floor((now - date) / 1000)

    if (seconds < 60) return `${seconds}s ago`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
    return `${Math.floor(seconds / 3600)}h ago`
  }

  // Styles
  const containerStyle = {
    backgroundColor: '#f8fafc',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    color: '#374151',
    lineHeight: 1.6,
  }

  const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '16px',
  }

  const headerTitleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111827',
    margin: 0,
    fontFamily: "'Poppins', -apple-system, sans-serif",
  }

  const pulseStyle = {
    width: '12px',
    height: '12px',
    backgroundColor: '#16a34a',
    borderRadius: '50%',
    animation: isTracking ? 'pulse 2s infinite' : 'none',
  }

  const controlCardStyle = {
    backgroundColor: 'white',
    padding: '16px',
    borderRadius: '8px',
    marginBottom: '16px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const buttonStyle = (isActive, color = '#2563eb') => ({
    padding: '12px 24px',
    fontSize: '16px',
    fontWeight: '600',
    border: 'none',
    borderRadius: '8px',
    cursor: isTracking && !isActive ? 'not-allowed' : 'pointer',
    backgroundColor: isActive ? '#ef4444' : color,
    color: 'white',
    transition: 'all 0.2s',
    opacity: isTracking && !isActive ? 0.5 : 1,
  })

  const badgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
    marginLeft: '12px',
  }

  const accuracyBoxStyle = {
    marginTop: '12px',
    padding: '12px',
    backgroundColor: '#f1f5f9',
    borderRadius: '6px',
    fontSize: '14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  }

  const accuracyValueStyle = (acc) => ({
    fontWeight: '600',
    color: getAccuracyColor(acc),
  })

  const mapContainerStyle = {
    height: '400px',
    borderRadius: '8px',
    marginBottom: '16px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const statsBarStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '12px',
    marginBottom: '16px',
  }

  const statCardStyle = {
    backgroundColor: 'white',
    padding: '12px',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const statLabelStyle = {
    fontSize: '12px',
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: '4px',
  }

  const statValueStyle = {
    fontSize: '18px',
    fontWeight: '700',
    color: '#1e293b',
  }

  const infoBoxStyle = {
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    color: '#1e40af',
    padding: '12px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    lineHeight: '1.6',
  }

  const errorStyle = {
    backgroundColor: '#fee2e2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  }

  if (!driverName) {
    return (
      <div style={containerStyle}>
        <div style={errorStyle}>
          Please set your driver name in the app to enable live tracking.
        </div>
      </div>
    )
  }

  return (
    <div style={containerStyle}>
      <style>{`
        @keyframes pulse {
          0% {
            opacity: 1;
            box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.7);
          }
          70% {
            box-shadow: 0 0 0 8px rgba(22, 163, 74, 0);
          }
          100% {
            opacity: 1;
            box-shadow: 0 0 0 0 rgba(22, 163, 74, 0);
          }
        }
      `}</style>

      {/* Header */}
      <div style={headerStyle}>
        <h2 style={headerTitleStyle}>Live GPS Tracking</h2>
        {isTracking && <div style={pulseStyle} />}
      </div>

      {/* Error message */}
      {error && <div style={errorStyle}>{error}</div>}

      {/* Control card */}
      <div style={controlCardStyle}>
        <div style={{ marginBottom: '12px' }}>
          {!isTracking ? (
            <button style={buttonStyle(false, '#16a34a')} onClick={startTracking}>
              Start Sharing Location
            </button>
          ) : (
            <>
              <button style={buttonStyle(true)} onClick={stopTracking}>
                Stop Tracking
              </button>
              <span style={badgeStyle}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#16a34a', borderRadius: '50%' }} />
                GPS Active
              </span>
            </>
          )}
        </div>

        {accuracy !== null && isTracking && (
          <div style={accuracyBoxStyle}>
            <span>
              Accuracy: ±<span style={accuracyValueStyle(accuracy)}>{Math.round(accuracy)}m</span> (
              {getAccuracyLabel(accuracy)})
            </span>
            <div
              style={{
                width: '12px',
                height: '12px',
                backgroundColor: getAccuracyColor(accuracy),
                borderRadius: '50%',
              }}
            />
          </div>
        )}
      </div>

      {/* Map */}
      {(currentPosition || isTracking) && (
        <div style={mapContainerStyle}>
          <MapContainer
            center={currentPosition ? [currentPosition.lat, currentPosition.lng] : [20.5937, 78.9629]}
            zoom={currentPosition ? 14 : 5}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution="© OpenStreetMap contributors"
            />

            {/* Location history trail */}
            {locationHistory.length > 1 && (
              <Polyline
                positions={locationHistory.map((loc) => [loc.lat, loc.lng])}
                color="#60a5fa"
                weight={2}
                opacity={0.5}
                dashArray="5, 5"
              />
            )}

            {/* Current position marker */}
            {currentPosition && (
              <Marker position={[currentPosition.lat, currentPosition.lng]}>
                <Popup>
                  <div style={{ minWidth: '180px' }}>
                    <div style={{ fontWeight: '600', marginBottom: '8px' }}>Your Location</div>
                    <div style={{ fontSize: '12px', marginBottom: '4px' }}>
                      <strong>Lat:</strong> {currentPosition.lat.toFixed(4)}
                    </div>
                    <div style={{ fontSize: '12px', marginBottom: '4px' }}>
                      <strong>Lng:</strong> {currentPosition.lng.toFixed(4)}
                    </div>
                    <div style={{ fontSize: '12px' }}>
                      <strong>Accuracy:</strong> ±{Math.round(accuracy)}m
                    </div>
                  </div>
                </Popup>
              </Marker>
            )}

            {/* Circle marker for current position (with pulse) */}
            {currentPosition && (
              <L.circleMarker
                center={[currentPosition.lat, currentPosition.lng]}
                radius={10}
                fill={true}
                fillColor="#3b82f6"
                fillOpacity={0.8}
                color="#1e40af"
                weight={2}
                pane="overlayPane"
              >
                <Popup>Connected</Popup>
              </L.circleMarker>
            )}
          </MapContainer>
        </div>
      )}

      {/* Stats bar */}
      {isTracking && (
        <div style={statsBarStyle}>
          <div style={statCardStyle}>
            <div style={statLabelStyle}>Locations Sent</div>
            <div style={statValueStyle}>{locationHistory.length}</div>
          </div>

          <div style={statCardStyle}>
            <div style={statLabelStyle}>Last Update</div>
            <div style={statValueStyle}>{getRelativeTime(lastUpdate)}</div>
          </div>

          <div style={statCardStyle}>
            <div style={statLabelStyle}>Status</div>
            <div style={{ ...statValueStyle, color: '#16a34a' }}>
              {wsConnection.current && wsConnection.current.readyState === WebSocket.OPEN
                ? 'Connected'
                : 'Connecting...'}
            </div>
          </div>
        </div>
      )}

      {/* Info box */}
      <div style={infoBoxStyle}>
        <strong>Privacy Notice:</strong> Your location is shared only while this tab is open and tracking is active.
        Passengers will see your approximate location on their map to help them meet you at the pickup point.
      </div>
    </div>
  )
}

export default LiveTracking
