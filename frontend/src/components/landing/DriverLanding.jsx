import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import SharedLandingLayout from './SharedLandingLayout'
import axiosInstance from '../../api/axios'

const DriverLanding = () => {
  const navigate = useNavigate()
  const [driverStats, setDriverStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const howItWorksRef = useRef(null)

  // Fetch public driver statistics on mount
  useEffect(() => {
    const fetchDriverStats = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await axiosInstance.get('/public/stats/driver-landing')
        setDriverStats({
          completedRidesToday: response.data.total_rides_completed_today,
          avgEarningsPerRide: response.data.avg_earnings_per_ride,
          passengersThisWeek: response.data.total_passengers_this_week,
          isLive: true
        })
      } catch (err) {
        console.error('Error fetching driver stats:', err)
        // Use motivational placeholder text
        setDriverStats({
          completedRidesToday: null,
          avgEarningsPerRide: 550,
          passengersThisWeek: null,
          isLive: false
        })
      } finally {
        setLoading(false)
      }
    }

    fetchDriverStats()
  }, [])

  const scrollToHowItWorks = () => {
    howItWorksRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleRegisterClick = () => {
    navigate('/login?tab=register&role=driver')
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
            background: '#dbeafe',
            color: '#1e40af',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: '600',
            marginBottom: '24px'
          }}>
            💰 Earn while you travel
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
            Turn your daily drive into income.
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '16px',
            color: '#64748b',
            lineHeight: '1.6',
            margin: '0 0 32px 0'
          }}>
            Offer seats on your regular route. Get paid securely. Meet trusted co-travelers.
          </p>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <button
              onClick={handleRegisterClick}
              style={{
                padding: '12px 32px',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
              onMouseLeave={(e) => e.target.style.background = '#2563eb'}
            >
              Start Offering Rides →
            </button>
            <button
              onClick={scrollToHowItWorks}
              style={{
                padding: '12px 32px',
                background: 'white',
                color: '#2563eb',
                border: '2px solid #2563eb',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#eff6ff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'white'
              }}
            >
              See how earnings work
            </button>
          </div>
        </div>

        {/* Earnings Card */}
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          border: '1px solid #e5e7eb'
        }}>
          {/* Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '24px',
            paddingBottom: '16px',
            borderBottom: '1px solid #e5e7eb'
          }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '20px',
              color: 'white'
            }}>
              �
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: '600', color: '#0f172a' }}>
                Earnings Preview
              </div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>
                {driverStats?.isLive ? 'What drivers are earning' : 'Typical earnings'}
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '16px'
          }}>
            {loading ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '20px', color: '#64748b', fontSize: '13px' }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  border: '2px solid #e5e7eb',
                  borderTop: '2px solid #2563eb',
                  borderRadius: '50%',
                  margin: '0 auto 10px',
                  animation: 'spin 1s linear infinite'
                }}></div>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                Loading stats...
              </div>
            ) : (
              <>
                {[
                  { 
                    label: 'Rides Completed Today', 
                    value: driverStats?.completedRidesToday !== null ? driverStats?.completedRidesToday : 'Active', 
                    color: '#2563eb',
                    unit: driverStats?.completedRidesToday !== null ? '' : ' drivers online'
                  },
                  { 
                    label: 'Avg per Ride', 
                    value: driverStats?.avgEarningsPerRide ? `₹${driverStats.avgEarningsPerRide}` : '₹300–800', 
                    color: '#16a34a',
                    unit: ''
                  },
                  { 
                    label: 'Passengers (This Week)', 
                    value: driverStats?.passengersThisWeek !== null ? driverStats?.passengersThisWeek : 'Growing', 
                    color: '#8b5cf6',
                    unit: driverStats?.passengersThisWeek !== null ? '' : ' community'
                  },
                  { 
                    label: 'Earning Potential', 
                    value: '₹3,000+', 
                    color: '#f59e0b',
                    unit: ' per month'
                  }
                ].map((stat, idx) => (
                  <div key={idx} style={{
                    padding: '16px',
                    background: '#f9fafb',
                    borderRadius: '8px'
                  }}>
                    <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                      {stat.label}
                    </div>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: '700',
                      color: stat.color
                    }}>
                      {stat.value}<span style={{ fontSize: '12px', fontWeight: '500', marginLeft: '4px' }}>{stat.unit}</span>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {!driverStats?.isLive && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: '#dbeafe',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#1e40af',
              fontWeight: '500'
            }}>
              📊 Drivers earn an average of ₹300–800 per ride
            </div>
          )}

          {/* CTA */}
          <button
            onClick={handleRegisterClick}
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '16px',
              background: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
            onMouseLeave={(e) => e.target.style.background = '#2563eb'}
          >
            Register as Driver
          </button>
        </div>
      </section>

      {/* Features Section */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '60px 40px',
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '40px'
      }}>
        {[
          {
            icon: '💰',
            title: 'Earn Per Seat',
            desc: 'Set your own price. We handle payments.'
          },
          {
            icon: '🔒',
            title: 'Secure Payments',
            desc: 'Funds held in escrow, released after ride.'
          },
          {
            icon: '⭐',
            title: 'Build Your Rating',
            desc: 'Great ratings unlock more bookings.'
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
        background: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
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
            Your car, your schedule, your earnings.
          </h2>
          <p style={{
            fontSize: '16px',
            color: '#bfdbfe',
            margin: '0 0 32px 0'
          }}>
            Start earning with RideWay today. Set your route, set your price, get paid.
          </p>
          <button
            onClick={handleRegisterClick}
            style={{
              padding: '12px 32px',
              background: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#1d4ed8'}
            onMouseLeave={(e) => e.target.style.background = '#2563eb'}
          >
            Register as Driver →
          </button>
        </div>
      </section>

      {/* How It Works */}
      <section ref={howItWorksRef} style={{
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
            { 
              num: '1', 
              title: 'Create your account',
              desc: 'Sign up and verify your documents'
            },
            { 
              num: '2', 
              title: 'Post your ride',
              desc: 'Add route, schedule, and price'
            },
            { 
              num: '3', 
              title: 'Passengers book',
              desc: 'Get paid instantly after ride ends'
            }
          ].map((step, idx) => (
            <div key={idx} style={{ textAlign: 'center' }}>
              <div style={{
                width: '60px',
                height: '60px',
                background: '#dbeafe',
                color: '#2563eb',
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

export default DriverLanding
