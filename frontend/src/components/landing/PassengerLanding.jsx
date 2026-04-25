import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import SharedLandingLayout from './SharedLandingLayout'
import axiosInstance from '../../api/axios'

const PassengerLanding = () => {
  const navigate = useNavigate()
  const [rideData, setRideData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const featuresRef = useRef(null)

  // Fetch real ride data on mount
  useEffect(() => {
    const fetchRideData = async () => {
      try {
        setLoading(true)
        setError(null)
        const rides = await axiosInstance.get('/rides/')
        if (rides.data && rides.data.length > 0) {
          const ride = rides.data[0]
          setRideData({
            pickup: ride.pickup,
            dropoff: ride.dropoff,
            price: ride.fare_estimate || 'N/A',
            totalSeats: ride.total_seats,
            availableSeats: ride.available_seats,
            driverName: ride.driver_name || 'Driver',
            driverRating: ride.avg_rating || 4.8,
            rideCount: ride.review_count || 0,
            id: ride.id
          })
        } else {
          setRideData(null)
        }
      } catch (err) {
        console.error('Error fetching rides:', err)
        setError('Unable to load rides')
      } finally {
        setLoading(false)
      }
    }

    fetchRideData()
  }, [])

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <SharedLandingLayout>
      {/* Hero Section */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '60px 40px',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '60px',
        alignItems: 'center'
      }}>
        <div>
          {/* Tag */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            background: '#dcfce7',
            color: '#166534',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: '600',
            marginBottom: '24px'
          }}>
            🇮🇳 Trusted across South India
          </div>

          {/* Headline */}
          <h1 style={{
            fontSize: '48px',
            fontWeight: '700',
            color: '#0f172a',
            lineHeight: '1.2',
            margin: '0 0 24px 0',
            fontFamily: "'Poppins', -apple-system, sans-serif"
          }}>
            Travel smarter. Share the ride.
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '16px',
            color: '#64748b',
            lineHeight: '1.6',
            margin: '0 0 32px 0'
          }}>
            Find affordable carpools with verified drivers. Book in seconds, travel with confidence.
          </p>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '12px 32px',
                background: '#16a34a',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#15803d'}
              onMouseLeave={(e) => e.target.style.background = '#16a34a'}
            >
              Find a Ride →
            </button>
            <button
              onClick={scrollToFeatures}
              style={{
                padding: '12px 32px',
                background: 'white',
                color: '#16a34a',
                border: '2px solid #16a34a',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#f0fdf4'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'white'
              }}
            >
              How it works
            </button>
          </div>
        </div>

        {/* Ride Card */}
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          border: '1px solid #e5e7eb'
        }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
              <div style={{ fontSize: '14px', marginBottom: '12px' }}>Loading available rides...</div>
              <div style={{
                width: '40px',
                height: '40px',
                border: '3px solid #e5e7eb',
                borderTop: '3px solid #16a34a',
                borderRadius: '50%',
                margin: '0 auto',
                animation: 'spin 1s linear infinite'
              }}></div>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          ) : error ? (
            <div style={{
              padding: '20px',
              background: '#fef2f2',
              borderRadius: '8px',
              color: '#991b1b',
              fontSize: '13px'
            }}>
              {error}
            </div>
          ) : rideData ? (
            <>
              <div style={{ marginBottom: '20px' }}>
                <div style={{
                  fontSize: '18px',
                  fontWeight: '700',
                  color: '#0f172a',
                  marginBottom: '8px'
                }}>
                  {rideData.pickup} → {rideData.dropoff}
                </div>
                <div style={{
                  fontSize: '13px',
                  color: '#64748b',
                  display: 'flex',
                  gap: '12px'
                }}>
                  <span>📅 Available now</span>
                </div>
              </div>

              {/* Price and Seats */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '16px',
                marginBottom: '20px',
                paddingBottom: '20px',
                borderBottom: '1px solid #e5e7eb'
              }}>
                <div>
                  <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Price per seat</div>
                  <div style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    color: '#16a34a'
                  }}>
                    ₹{rideData.price}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '12px', color: '#9ca3af', marginBottom: '4px' }}>Seats left</div>
                  <div style={{
                    fontSize: '20px',
                    fontWeight: '700',
                    color: '#2563eb'
                  }}>
                    {rideData.availableSeats} of {rideData.totalSeats}
                  </div>
                </div>
              </div>

              {/* Driver Info */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '20px'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #16a34a, #15803d)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '20px',
                  color: 'white',
                  fontWeight: '600'
                }}>
                  {rideData.driverName.charAt(0)}
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a' }}>
                    {rideData.driverName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    ⭐ {rideData.driverRating.toFixed(1)} ({rideData.rideCount} rides)
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate('/login')}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: '#16a34a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#15803d'}
                onMouseLeave={(e) => e.target.style.background = '#16a34a'}
              >
                Book Now
              </button>
            </>
          ) : (
            <div style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: '#64748b'
            }}>
              <div style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px', color: '#0f172a' }}>No rides right now</div>
              <p style={{ margin: '0 0 16px 0', fontSize: '13px' }}>Check back soon or get notified when new rides match your route</p>
              <button
                onClick={() => navigate('/login')}
                style={{
                  padding: '10px 24px',
                  background: '#16a34a',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#15803d'}
                onMouseLeave={(e) => e.target.style.background = '#16a34a'}
              >
                Get notified
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section ref={featuresRef} style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '60px 40px',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '40px'
      }}>
        {[
          {
            icon: '🛡',
            title: 'Verified Drivers',
            desc: 'Every driver is ID-verified by our team'
          },
          {
            icon: '₹',
            title: 'Transparent Pricing',
            desc: 'See the full fare before you book. No surprises.'
          },
          {
            icon: '📍',
            title: 'Live Tracking',
            desc: 'Track your ride in real time once it starts'
          }
        ].map((feature, idx) => (
          <div key={idx} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>
              {feature.icon}
            </div>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              color: '#0f172a',
              margin: '0 0 12px 0'
            }}>
              {feature.title}
            </h3>
            <p style={{
              fontSize: '14px',
              color: '#64748b',
              margin: 0
            }}>
              {feature.desc}
            </p>
          </div>
        ))}
      </section>

      {/* CTA Banner */}
      <section style={{
        background: 'linear-gradient(135deg, #0f172a, #1e293b)',
        padding: '60px 40px',
        textAlign: 'center',
        color: 'white'
      }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: '32px',
            fontWeight: '700',
            margin: '0 0 16px 0'
          }}>
            Never miss a carpool
          </h2>
          <p style={{
            fontSize: '16px',
            color: '#cbd5e1',
            margin: '0 0 32px 0'
          }}>
            Drivers post rides up to 3 days early. Book your seat fast and save on every trip.
          </p>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '12px 32px',
              background: '#16a34a',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#15803d'}
            onMouseLeave={(e) => e.target.style.background = '#16a34a'}
          >
            Find a Ride
          </button>
        </div>
      </section>

      {/* How It Works */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '60px 40px'
      }}>
        <h2 style={{
          fontSize: '32px',
          fontWeight: '700',
          color: '#0f172a',
          textAlign: 'center',
          marginBottom: '50px'
        }}>
          How it works
        </h2>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '40px'
        }}>
          {[
            { num: '1', title: 'Search your route', desc: 'Enter pickup and dropoff locations' },
            { num: '2', title: 'Book a seat instantly', desc: 'Choose your ride and book in seconds' },
            { num: '3', title: 'Travel and rate', desc: 'Complete your journey and rate your driver' }
          ].map((step, idx) => (
            <div key={idx} style={{ textAlign: 'center' }}>
              <div style={{
                width: '60px',
                height: '60px',
                background: '#dcfce7',
                color: '#16a34a',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                fontWeight: '700',
                margin: '0 auto 16px'
              }}>
                {step.num}
              </div>
              <h3 style={{
                fontSize: '16px',
                fontWeight: '600',
                color: '#0f172a',
                margin: '0 0 8px 0'
              }}>
                {step.title}
              </h3>
              <p style={{
                fontSize: '14px',
                color: '#64748b',
                margin: 0
              }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </SharedLandingLayout>
  )
}

export default PassengerLanding
