import React, { useState, useEffect } from 'react'
import { getDriverEarnings } from '../../api/axios'
import { toIST } from '../../utils/timeUtils'

const Earnings = () => {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    fetchEarningsData()
  }, [])

  const fetchEarningsData = async () => {
    setLoading(true)
    try {
      const earningsSummary = await getDriverEarnings()
      setPayments(earningsSummary?.payments || [])
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to load earnings'
      setErrorMsg(errMsg)
      setPayments([])
    } finally {
      setLoading(false)
    }
  }

  // Calculate summary stats
  const totalEarned = payments.filter((p) => p.status === 'released' || p.status === 'held').reduce((sum, p) => sum + p.amount, 0)
  const thisMonthEarned = payments.filter((p) => {
    if (p.status !== 'released') return false
    const paymentDate = new Date(p.released_at || p.created_at)
    const now = new Date()
    return paymentDate.getMonth() === now.getMonth() && paymentDate.getFullYear() === now.getFullYear()
  }).reduce((sum, p) => sum + p.amount, 0)
  const pendingPayout = payments.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0)

  // Sort payments for timeline (most recent first)
  const sortedPayments = [...payments].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const getStatusColor = (status) => {
    switch (status) {
      case 'released': return '#16a34a'
      case 'held': return '#f59e0b'
      case 'pending': return '#6b7280'
      default: return '#6b7280'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'released': return '✅'
      case 'held': return '⏳'
      case 'pending': return '⏳'
      default: return '❓'
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading earnings data...</p>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
          Earnings Dashboard
        </h1>
        <p style={{ margin: 0, fontSize: '13px', color: '#6b7280', fontWeight: '400' }}>
          Track your ride earnings and payment history
        </p>
      </div>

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

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '48px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #16a34a, #15803d)',
          borderRadius: '16px',
          padding: '28px',
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute',
            right: '-20px',
            top: '-20px',
            width: '100px',
            height: '100px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '50%'
          }} />
          <div>
            <p style={{
              margin: '0 0 8px 0',
              fontSize: '11px',
              fontWeight: '700',
              letterSpacing: '0.1em',
              opacity: 0.8,
              textTransform: 'uppercase'
            }}>
              Total Earned
            </p>
            <p style={{
              margin: 0,
              fontSize: '40px',
              fontWeight: '800',
              fontFamily: "'Poppins', -apple-system, sans-serif",
              textShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}>
              ₹{totalEarned.toLocaleString()}
            </p>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', opacity: 0.75 }}>
              Includes held funds
            </p>
          </div>
        </div>

        <div style={{
          background: 'white',
          border: '2px solid #e5e7eb',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div>
              <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em' }}>This Month</p>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: '#1f2937', fontFamily: "'Poppins', -apple-system, sans-serif" }}>₹{thisMonthEarned.toLocaleString()}</p>
            </div>
          </div>
          <div style={{ width: '100%', height: '4px', background: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{
              width: totalEarned > 0 ? `${(thisMonthEarned / totalEarned) * 100}%` : '0%',
              height: '100%',
              background: '#2563eb',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>

        <div style={{
          background: 'white',
          border: '2px solid #fef3c7',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <polyline points="12,6 12,12 16,14"/>
              </svg>
            </div>
            <div>
              <p style={{ margin: '0 0 4px 0', fontSize: '12px', color: '#6b7280', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Pending Payout</p>
              <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: '#16a34a', fontFamily: "'Poppins', -apple-system, sans-serif" }}>₹{pendingPayout.toLocaleString()}</p>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
            Funds held in escrow, awaiting release
          </p>
        </div>
      </div>

      {/* Payment Timeline */}
      <div style={{ marginBottom: '48px' }}>
        <h2 style={{ margin: '0 0 24px 0', fontSize: '24px', fontWeight: '600', color: '#1f2937' }}>
          Payment History
        </h2>
        
        {sortedPayments.length === 0 ? (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '48px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #e5e7eb'
          }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1" style={{ margin: '0 auto 16px' }}>
              <path d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>
            </svg>
            <p style={{ margin: 0, fontSize: '16px', color: '#6b7280' }}>No payment history yet</p>
            <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: '#9ca3af' }}>Complete rides to start earning</p>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            {/* Timeline line */}
            <div style={{
              position: 'absolute',
              left: '24px',
              top: '0',
              bottom: '0',
              width: '2px',
              background: '#e5e7eb'
            }} />
            
            {sortedPayments.map((payment, index) => (
              <div key={payment.id} style={{
                display: 'flex',
                gap: '16px',
                marginBottom: '24px',
                position: 'relative'
              }}>
                {/* Timeline dot */}
                <div style={{
                  width: '16px',
                  height: '16px',
                  borderRadius: '50%',
                  background: getStatusColor(payment.status),
                  border: '3px solid white',
                  boxShadow: '0 0 0 3px rgba(0,0,0,0.05)',
                  position: 'relative',
                  zIndex: 1,
                  marginTop: '6px'
                }} />
                
                {/* Content */}
                <div style={{
                  flex: 1,
                  background: 'white',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                        <span style={{ fontSize: '18px' }}>{getStatusIcon(payment.status)}</span>
                        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#1f2937' }}>
                          {payment.route || `${payment.pickup} → ${payment.dropoff}`}
                        </h3>
                        <span style={{
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: '600',
                          textTransform: 'uppercase',
                          background: payment.status === 'released' ? '#dcfce7' : payment.status === 'held' ? '#fef3c7' : '#f3f4f6',
                          color: payment.status === 'released' ? '#166534' : payment.status === 'held' ? '#92400e' : '#374151'
                        }}>
                          {payment.status === 'held' ? 'In Escrow' : payment.status}
                        </span>
                      </div>
                      <p style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#6b7280' }}>
                        {toIST(payment.created_at)}
                      </p>
                      {payment.status === 'released' && payment.released_at && (
                        <p style={{ margin: 0, fontSize: '12px', color: '#16a34a' }}>
                          Released on {toIST(payment.released_at)}
                        </p>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#1f2937' }}>
                        ₹{payment.amount.toLocaleString()}
                      </p>
                      <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
                        Ride #{payment.ride_id}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Earnings
