import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import SharedLandingLayout from './SharedLandingLayout'
import axiosInstance from '../../api/axios'
import { timeAgo } from '../../utils/timeUtils'

const AdminLanding = () => {
  const navigate = useNavigate()
  const [adminStats, setAdminStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch real platform statistics from public endpoint
  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await axiosInstance.get('/public/stats/platform')
        setAdminStats({
          totalDriversApproved: response.data.total_drivers_approved,
          activeRides: response.data.total_active_rides,
          totalRides: response.data.total_rides_completed,
          totalRevenue: response.data.total_platform_revenue,
          isLive: true,
          error: null
        })
      } catch (err) {
        console.error('Error fetching admin stats:', err)
        // Show dashes when data is unavailable
        setAdminStats({
          totalDriversApproved: '-',
          activeRides: '-',
          totalRides: '-',
          totalRevenue: '-',
          isLive: false,
          error: 'Could not load live data'
        })
      } finally {
        setLoading(false)
      }
    }

    fetchAdminStats()
  }, [])

  const handleDashboardClick = () => {
    navigate('/login?tab=login&role=admin')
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
            background: '#ede9fe',
            color: '#6b21a8',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: '600',
            marginBottom: '24px'
          }}>
            ⚙️ Platform Operations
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
            Manage RideWay with full control.
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '16px',
            color: '#64748b',
            lineHeight: '1.6',
            margin: '0 0 32px 0'
          }}>
            Monitor rides, verify drivers, manage payments, and ensure platform safety with real-time analytics and controls.
          </p>

          {/* Button */}
          <button
            onClick={handleDashboardClick}
            style={{
              padding: '12px 32px',
              background: '#7c3aed',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#6d28d9'}
            onMouseLeave={(e) => e.target.style.background = '#7c3aed'}
          >
            Go to Dashboard
          </button>
        </div>

        {/* Stats Card Mockup */}
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
          border: '1px solid #e5e7eb'
        }}>
          {/* Header */}
          <div style={{
            marginBottom: '24px',
            paddingBottom: '16px',
            borderBottom: '1px solid #e5e7eb'
          }}>
            <div style={{
              fontSize: '14px',
              fontWeight: '600',
              color: '#0f172a'
            }}>
              Platform Overview
            </div>
            <div style={{
              fontSize: '12px',
              color: '#64748b',
              marginTop: '4px'
            }}>
              {adminStats?.isLive ? 'Live platform data' : 'Sample statistics'}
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
                  borderTop: '2px solid #7c3aed',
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
                  { label: 'Drivers Approved', value: adminStats?.totalDriversApproved !== '-' ? adminStats?.totalDriversApproved : '-', color: '#7c3aed', bg: '#ede9fe' },
                  { label: 'Active Rides', value: adminStats?.activeRides !== '-' ? adminStats?.activeRides : '-', color: '#2563eb', bg: '#dbeafe' },
                  { label: 'Rides Completed', value: adminStats?.totalRides !== '-' ? adminStats?.totalRides : '-', color: '#16a34a', bg: '#dcfce7' },
                  { label: 'Revenue', value: adminStats?.totalRevenue !== '-' ? `₹${adminStats?.totalRevenue}` : '-', color: '#f59e0b', bg: '#fef3c7' }
                ].map((stat, idx) => (
                  <div key={idx} style={{
                    padding: '16px',
                    background: stat.bg,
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
                      {stat.value}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

          {adminStats?.error && (
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: '#fef2f2',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#991b1b',
              fontWeight: '500'
            }}>
              📡 {adminStats.error}
            </div>
          )}

          {/* CTA */}
          <button
            onClick={handleDashboardClick}
            style={{
              width: '100%',
              padding: '12px',
              marginTop: '16px',
              background: '#7c3aed',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.target.style.background = '#6d28d9'}
            onMouseLeave={(e) => e.target.style.background = '#7c3aed'}
          >
            Access Full Dashboard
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
            icon: '✅',
            title: 'Driver Verification',
            desc: 'Review and approve driver documents, monitor compliance.'
          },
          {
            icon: '💳',
            title: 'Payment Control',
            desc: 'Release, hold, or refund payments with full audit trails.'
          },
          {
            icon: '📊',
            title: 'Analytics',
            desc: 'Track platform metrics, demand patterns, and revenue trends.'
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

      {/* Recent Activity Timeline */}
      <section style={{
        background: '#f9fafb',
        padding: '60px 40px'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: '28px',
            fontWeight: '700',
            color: '#0f172a',
            marginBottom: '40px'
          }}>
            Recent Activity
          </h2>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            {[
              {
                timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
                event: 'Driver Verification',
                detail: 'Priya Sharma approved after document review',
                icon: '✅',
                color: '#16a34a'
              },
              {
                timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
                event: 'Payment Released',
                detail: '₹4,200 released to Rajan Kumar (12 rides)',
                icon: '💸',
                color: '#2563eb'
              },
              {
                timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
                event: 'Ride Completed',
                detail: 'Coimbatore → Chennai · 3 passengers · ₹1,050 collected',
                icon: '🎉',
                color: '#7c3aed'
              }
            ].map((activity, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  gap: '16px',
                  padding: '16px',
                  background: 'white',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb'
                }}
              >
                {/* Timeline dot */}
                <div
                  style={{
                    width: '40px',
                    minWidth: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    background: activity.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    color: 'white'
                  }}
                >
                  {activity.icon}
                </div>

                {/* Activity Info */}
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: '#0f172a',
                    marginBottom: '4px'
                  }}>
                    {activity.event}
                  </div>
                  <div style={{
                    fontSize: '13px',
                    color: '#64748b',
                    marginBottom: '4px'
                  }}>
                    {activity.detail}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: '#9ca3af'
                  }}>
                    {timeAgo(activity.timestamp)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* View All Link */}
          <button
            style={{
              marginTop: '24px',
              padding: '10px 20px',
              background: 'white',
              color: '#7c3aed',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.target.style.background = '#ede9fe'
              e.target.style.borderColor = '#7c3aed'
            }}
            onMouseLeave={(e) => {
              e.target.style.background = 'white'
              e.target.style.borderColor = '#e5e7eb'
            }}
          >
            View all activity logs →
          </button>
        </div>
      </section>

      {/* Key Metrics */}
      <section style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '60px 40px'
      }}>
        <h2 style={{
          fontSize: '28px',
          fontWeight: '700',
          color: '#0f172a',
          marginBottom: '40px'
        }}>
          Platform Health
        </h2>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '20px'
        }}>
          {[
            { label: 'Avg Driver Rating', value: '4.7★', trend: '↑ 0.2' },
            { label: 'Ride Completion', value: '98.5%', trend: '↑ 0.5%' },
            { label: 'Avg Revenue/Ride', value: '₹875', trend: '↑ 2.1%' },
            { label: 'Support Tickets', value: '3', trend: '↓ 1' }
          ].map((metric, idx) => (
            <div
              key={idx}
              style={{
                padding: '20px',
                background: 'white',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                textAlign: 'center'
              }}
            >
              <div style={{
                fontSize: '12px',
                color: '#64748b',
                marginBottom: '8px'
              }}>
                {metric.label}
              </div>
              <div style={{
                fontSize: '24px',
                fontWeight: '700',
                color: '#0f172a',
                marginBottom: '4px'
              }}>
                {metric.value}
              </div>
              <div style={{
                fontSize: '12px',
                color: '#16a34a',
                fontWeight: '600'
              }}>
                {metric.trend}
              </div>
            </div>
          ))}
        </div>
      </section>
    </SharedLandingLayout>
  )
}

export default AdminLanding
