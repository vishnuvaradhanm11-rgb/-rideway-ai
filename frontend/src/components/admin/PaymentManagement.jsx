import { useState, useEffect } from 'react'
import axios from 'axios'
import { formatIST } from '../../utils/timeUtils'

const PaymentManagement = () => {
  const [payments, setPayments] = useState([])
  const [filteredPayments, setFilteredPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [bulkLoading, setBulkLoading] = useState(false)
  const [fraudFlags, setFraudFlags] = useState([])
  const [stats, setStats] = useState({
    held: 0,
    released: 0,
    refunded: 0,
  })

  useEffect(() => {
    fetchPayments()
    fetchStats()
  }, [])

  useEffect(() => {
    filterPayments()
  }, [payments, statusFilter])

  useEffect(() => {
    detectFraud()
  }, [payments])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await axios.get('http://localhost:8000/payments/all')
      setPayments(response.data || [])
    } catch (err) {
      const errorData = err?.response?.data
      let errMsg = 'Failed to fetch payments'
      
      if (typeof errorData === 'string') {
        errMsg = errorData
      } else if (errorData?.detail) {
        if (typeof errorData.detail === 'string') {
          errMsg = errorData.detail
        } else if (errorData.detail?.message) {
          errMsg = errorData.detail.message
        } else {
          errMsg = 'Server error occurred'
        }
      } else if (err?.message) {
        errMsg = err.message
      }
      
      setError(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:8000/payments/stats')
      setStats({
        held: response.data.payment_breakdown?.held_in_escrow || 0,
        released: response.data.payment_breakdown?.released_to_drivers || 0,
        refunded: response.data.payment_breakdown?.refunded_to_passengers || 0,
      })
    } catch (err) {
      console.error('Failed to fetch payment stats:', err)
    }
  }

  const filterPayments = () => {
    if (statusFilter === 'all') {
      setFilteredPayments(payments)
    } else {
      setFilteredPayments(payments.filter((p) => p.status === statusFilter))
    }
  }

  const detectFraud = () => {
    const pendingCounts = {}
    payments.forEach((payment) => {
      if (payment.status === 'pending') {
        pendingCounts[payment.passenger_name] = (pendingCounts[payment.passenger_name] || 0) + 1
      }
    })
    const flagged = Object.entries(pendingCounts)
      .filter(([, count]) => count >= 3)
      .map(([name, count]) => ({ name, count }))
    setFraudFlags(flagged)
  }

  const handleReleasePayment = async (paymentId, amount, driverName) => {
    try {
      await axios.post(`http://localhost:8000/admin/payments/${paymentId}/release`)
      setPayments(payments.map((p) => (p.id === paymentId ? { ...p, status: 'released' } : p)))
      showToast(`✅ Released ₹${amount} to ${driverName}`)
      fetchStats()
    } catch (err) {
      const errorData = err?.response?.data
      let errMsg = 'Failed to release payment'
      
      if (typeof errorData === 'string') {
        errMsg = errorData
      } else if (errorData?.detail) {
        if (typeof errorData.detail === 'string') {
          errMsg = errorData.detail
        } else if (errorData.detail?.message) {
          errMsg = errorData.detail.message
        } else {
          errMsg = 'Server error occurred'
        }
      } else if (err?.message) {
        errMsg = err.message
      }
      
      setError(errMsg)
    }
  }

  const handleBulkRelease = async () => {
    try {
      setBulkLoading(true)
      const response = await axios.post('http://localhost:8000/payments/release/bulk')
      const releasedIds = response.data?.released_booking_ids || []

      if (releasedIds.length === 0) {
        showToast('No held payments eligible for release')
      } else {
        setPayments((prev) =>
          prev.map((p) =>
            releasedIds.includes(p.booking_id) ? { ...p, status: 'released' } : p
          )
        )
        showToast(`Released ${releasedIds.length} held payment(s)`)
      }

      fetchStats()
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Bulk release failed'
      setError(errMsg)
    } finally {
      setBulkLoading(false)
    }
  }

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(''), 3000)
  }

  const handleRefundPayment = async (paymentId, amount, passengerName) => {
    try {
      await axios.post(`http://localhost:8000/admin/payments/${paymentId}/refund`)
      setPayments(payments.map((p) => (p.id === paymentId ? { ...p, status: 'refunded' } : p)))
      showToast(`✅ Refunded ₹${amount} to ${passengerName}`)
    } catch (err) {
      const errorData = err?.response?.data
      let errMsg = 'Failed to refund payment'
      
      if (typeof errorData === 'string') {
        errMsg = errorData
      } else if (errorData?.detail) {
        if (typeof errorData.detail === 'string') {
          errMsg = errorData.detail
        } else if (errorData.detail?.message) {
          errMsg = errorData.detail.message
        } else {
          errMsg = 'Server error occurred'
        }
      } else if (err?.message) {
        errMsg = err.message
      }
      
      setError(errMsg)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#fbbf24' // amber
      case 'held':
        return '#60a5fa' // blue
      case 'released':
        return '#4ade80' // green
      case 'refunded':
        return '#9ca3af' // gray
      default:
        return '#94a3b8'
    }
  }

  const getStatusLabel = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  // Styles
  const containerStyle = {
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    color: '#374151',
    lineHeight: 1.6,
  }

  const headerStyle = {
    marginBottom: '24px',
  }

  const titleStyle = {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '16px',
    margin: 0,
  }

  const statsGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  }

  const statCardStyle = {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const statLabelStyle = {
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: '8px',
  }

  const statValueStyle = {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1e293b',
  }

  const controlsStyle = {
    display: 'flex',
    gap: '12px',
    marginBottom: '24px',
    flexWrap: 'wrap',
  }

  const pipelineStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '20px',
    flexWrap: 'wrap',
  }

  const pipelineStepStyle = (bg, color) => ({
    padding: '8px 14px',
    borderRadius: '999px',
    backgroundColor: bg,
    color,
    fontSize: '12px',
    fontWeight: '700',
  })

  const selectStyle = {
    padding: '10px 12px',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '500',
    backgroundColor: 'white',
    cursor: 'pointer',
  }

  const errorBoxStyle = {
    backgroundColor: '#fee2e2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  }

  const toastStyle = {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    backgroundColor: '#dcfce7',
    border: '1px solid #bbf7d0',
    color: '#166534',
    padding: '12px 16px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    fontSize: '14px',
    fontWeight: '600',
    zIndex: 1000,
    animation: 'slideIn 0.3s ease-out',
  }

  const tableStyle = {
    width: '100%',
    borderCollapse: 'collapse',
    backgroundColor: 'white',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const thStyle = {
    padding: '16px',
    textAlign: 'left',
    fontFamily: "'Poppins', -apple-system, sans-serif",
    fontSize: '11px',
    fontWeight: '600',
    color: '#9ca3af',
    backgroundColor: '#f1f5f9',
    borderBottom: '1px solid #cbd5e1',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  }

  const tdStyle = {
    padding: '16px',
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    borderBottom: '1px solid #e2e8f0',
    color: '#374151',
  }

  const statusBadgeStyle = (status) => ({
    display: 'inline-block',
    padding: '6px 12px',
    backgroundColor: getStatusColor(status),
    color: status === 'pending' || status === 'held' ? '#1e293b' : 'white',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: '600',
  })

  const buttonStyle = {
    padding: '8px 12px',
    backgroundColor: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
  }

  const loadingStyle = {
    textAlign: 'center',
    padding: '60px 24px',
    color: '#64748b',
    fontSize: '16px',
  }

  if (loading) {
    return <div style={loadingStyle}>Loading payments...</div>
  }

  return (
    <div style={containerStyle}>
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>

      <div style={headerStyle}>
        <h1 style={titleStyle}>Payment Management</h1>
      </div>

      {error && typeof error === 'string' && error.length > 0 && <div style={errorBoxStyle}>{error}</div>}
      {toast && <div style={toastStyle}>{toast}</div>}

      <div style={pipelineStyle}>
        <span style={pipelineStepStyle('#fde68a', '#92400e')}>Pending</span>
        <span style={{ color: '#94a3b8' }}>→</span>
        <span style={pipelineStepStyle('#bfdbfe', '#1e3a8a')}>Held / Escrow</span>
        <span style={{ color: '#94a3b8' }}>→</span>
        <span style={pipelineStepStyle('#bbf7d0', '#166534')}>Released to Driver</span>
      </div>

      {/* Summary Stats */}
      <div style={statsGridStyle}>
        <div style={statCardStyle}>
          <div style={statLabelStyle}>Held in Escrow</div>
          <div style={statValueStyle}>₹{stats.held.toLocaleString('en-IN')}</div>
        </div>
        <div style={statCardStyle}>
          <div style={statLabelStyle}>Released to Drivers</div>
          <div style={statValueStyle}>₹{stats.released.toLocaleString('en-IN')}</div>
        </div>
        <div style={statCardStyle}>
          <div style={statLabelStyle}>Refunded to Passengers</div>
          <div style={statValueStyle}>₹{stats.refunded.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Controls */}
      <div style={controlsStyle}>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="held">Held (Escrow)</option>
          <option value="released">Released</option>
          <option value="refunded">Refunded</option>
        </select>
        <button
          onClick={handleBulkRelease}
          disabled={bulkLoading}
          style={{
            padding: '10px 14px',
            backgroundColor: '#1d4ed8',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: bulkLoading ? 'not-allowed' : 'pointer',
            opacity: bulkLoading ? 0.7 : 1
          }}
        >
          {bulkLoading ? 'Releasing...' : 'Release all held payments for completed rides'}
        </button>
      </div>

      {fraudFlags.length > 0 && (
        <div
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '13px'
          }}
        >
          <strong>Fraud check:</strong> {fraudFlags.map((f) => `${f.name} (${f.count} pending)`).join(', ')}
        </div>
      )}

      {/* Payments Table */}
      <table style={tableStyle}>
        <thead>
          <tr style={{ backgroundColor: '#f1f5f9' }}>
            <th style={thStyle}>Booking ID</th>
            <th style={thStyle}>Passenger</th>
            <th style={thStyle}>Driver</th>
            <th style={thStyle}>Route</th>
            <th style={thStyle}>Amount</th>
            <th style={thStyle}>Status</th>
            <th style={thStyle}>Created</th>
            <th style={thStyle}>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredPayments.map((payment) => (
            <tr key={payment.id}>
              <td style={tdStyle}>#{payment.booking_id}</td>
              <td style={tdStyle}>{payment.passenger_name}</td>
              <td style={tdStyle}>{payment.driver_name}</td>
              <td style={tdStyle}>{payment.route}</td>
              <td style={tdStyle}>₹{payment.amount.toLocaleString('en-IN')}</td>
              <td style={tdStyle}>
                <span style={statusBadgeStyle(payment.status)}>{getStatusLabel(payment.status)}</span>
              </td>
              <td style={tdStyle}>{formatIST(payment.created_at)}</td>
              <td style={tdStyle}>
                {(payment.status === 'pending' || payment.status === 'held') && (
                  <button
                    style={buttonStyle}
                    onClick={() => handleReleasePayment(payment.id, payment.amount, payment.driver_name)}
                    onMouseEnter={(e) => (e.target.style.backgroundColor = '#2563eb')}
                    onMouseLeave={(e) => (e.target.style.backgroundColor = '#3b82f6')}
                  >
                    Release to Driver
                  </button>
                )}
                {payment.status === 'pending' && payment.ride_status !== 'completed' && (
                  <button
                    style={{
                      ...buttonStyle,
                      backgroundColor: '#dc2626',
                      marginLeft: '8px'
                    }}
                    onClick={() => handleRefundPayment(payment.id, payment.amount, payment.passenger_name)}
                    onMouseEnter={(e) => (e.target.style.backgroundColor = '#b91c1c')}
                    onMouseLeave={(e) => (e.target.style.backgroundColor = '#dc2626')}
                  >
                    Refund
                  </button>
                )}
                {payment.status === 'released' && <span style={{ color: '#94a3b8' }}>—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filteredPayments.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>
          No payments found with current filter
        </div>
      )}
    </div>
  )
}

export default PaymentManagement
