import { useState, useEffect } from 'react'
import axios from 'axios'
import { toIST } from '../../utils/timeUtils'

const DriverApprovals = () => {
  const [pendingDrivers, setPendingDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => {
    fetchPendingDrivers()
  }, [])

  const fetchPendingDrivers = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await axios.get('http://localhost:8000/admin/drivers/pending')
      setPendingDrivers(response.data || [])
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch pending drivers'
      setError(errMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (driverId, driverName) => {
    try {
      await axios.post(`http://localhost:8000/admin/drivers/${driverId}/approve`)
      setPendingDrivers(pendingDrivers.filter((d) => d.id !== driverId))
      showToast(`✅ ${driverName} approved successfully`)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to approve driver'
      setError(errMsg)
    }
  }

  const handleReject = async (driverId, driverName, reason) => {
    try {
      await axios.post(`http://localhost:8000/admin/drivers/${driverId}/reject`, { reason })
      setPendingDrivers(pendingDrivers.filter((d) => d.id !== driverId))
      showToast(`❌ ${driverName} rejected`)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to reject driver'
      setError(errMsg)
    }
  }

  const showToast = (message) => {
    setToast(message)
    setTimeout(() => setToast(''), 3000)
  }

  // Styles
  const containerStyle = {
    fontFamily: "'Inter', -apple-system, sans-serif",
    fontSize: '14px',
    color: '#374151',
    lineHeight: 1.6,
  }

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  }

  const titleStyle = {
    fontSize: '20px',
    fontWeight: '700',
    color: '#111827',
    margin: 0,
    fontFamily: "'Poppins', -apple-system, sans-serif",
  }

  const countBadgeStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    backgroundColor: '#fef3c7',
    color: '#92400e',
    borderRadius: '50%',
    fontSize: '14px',
    fontWeight: '700',
    marginLeft: '12px',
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

  const emptyStateStyle = {
    textAlign: 'center',
    padding: '60px 24px',
    backgroundColor: 'white',
    borderRadius: '12px',
    border: '2px dashed #cbd5e1',
  }

  const emptyIconStyle = {
    fontSize: '48px',
    marginBottom: '12px',
  }

  const emptyTitleStyle = {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: '8px',
  }

  const emptyTextStyle = {
    fontSize: '14px',
    color: '#64748b',
  }

  const modalOverlayStyle = {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.45)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  }

  const modalStyle = {
    background: 'white',
    borderRadius: '14px',
    padding: '24px',
    width: '90%',
    maxWidth: '420px',
    boxShadow: '0 18px 30px rgba(15, 23, 42, 0.2)',
  }

  const cardsContainerStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
    gap: '16px',
  }

  const cardStyle = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
    borderLeft: '4px solid #f59e0b',
  }

  const cardHeaderStyle = {
    marginBottom: '16px',
  }

  const driverNameStyle = {
    fontSize: '16px',
    fontWeight: '600',
    color: '#111827',
    marginBottom: '4px',
    fontFamily: "'Poppins', -apple-system, sans-serif",
  }

  const registrationDateStyle = {
    fontSize: '12px',
    color: '#94a3b8',
  }

  const detailRowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    paddingBottom: '12px',
    borderBottom: '1px solid #e2e8f0',
    marginBottom: '12px',
    fontSize: '14px',
  }

  const detailLabelStyle = {
    color: '#64748b',
    fontWeight: '600',
  }

  const detailValueStyle = {
    color: '#1e293b',
    fontWeight: '600',
  }

  const buttonGroupStyle = {
    display: 'flex',
    gap: '12px',
    marginTop: '16px',
  }

  const buttonStyle = (type) => ({
    flex: 1,
    padding: '10px 16px',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.2s',
    backgroundColor: type === 'approve' ? '#16a34a' : '#dc2626',
    color: 'white',
  })

  const loadingStyle = {
    textAlign: 'center',
    padding: '60px 24px',
    color: '#64748b',
    fontSize: '16px',
  }

  if (loading) {
    return <div style={loadingStyle}>Loading pending driver approvals...</div>
  }

  if (pendingDrivers.length === 0) {
    return (
      <>
        <div style={headerStyle}>
          <h1 style={titleStyle}>Driver Approvals</h1>
        </div>
        <div style={emptyStateStyle}>
          <div style={emptyIconStyle}>✅</div>
          <div style={emptyTitleStyle}>No pending approvals</div>
          <div style={emptyTextStyle}>All driver registrations have been reviewed</div>
        </div>
      </>
    )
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
        <h1 style={titleStyle}>
          Driver Approvals
          <span style={countBadgeStyle}>{pendingDrivers.length}</span>
        </h1>
      </div>

      {error && <div style={errorBoxStyle}>{String(error)}</div>}

      {toast && <div style={toastStyle}>{toast}</div>}

      {rejectTarget && (
        <div style={modalOverlayStyle}>
          <div style={modalStyle}>
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>
              Reject {rejectTarget.name}?
            </h3>
            <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '14px' }}>
              Provide a reason (optional). This will keep the driver unverified.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (optional)"
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                resize: 'none',
                fontSize: '13px'
              }}
            />
            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <button
                onClick={() => {
                  setRejectTarget(null)
                  setRejectReason('')
                }}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  color: '#475569',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Keep Pending
              </button>
              <button
                onClick={() => {
                  handleReject(rejectTarget.id, rejectTarget.name, rejectReason)
                  setRejectTarget(null)
                  setRejectReason('')
                }}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: 'white',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Reject Driver
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={cardsContainerStyle}>
        {pendingDrivers.map((driver) => (
          <div key={driver.id} style={cardStyle}>
            <div style={cardHeaderStyle}>
              <div style={driverNameStyle}>{driver.name}</div>
              <div style={registrationDateStyle}>
                Registered: {toIST(driver.created_at)}
              </div>
            </div>

            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>Email</span>
              <span style={detailValueStyle}>{driver.email || 'N/A'}</span>
            </div>

            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>Phone</span>
              <span style={detailValueStyle}>{driver.phone || 'N/A'}</span>
            </div>

            <div style={detailRowStyle}>
              <span style={detailLabelStyle}>Vehicle Type</span>
              <span style={detailValueStyle}>{driver.vehicle_type || 'N/A'}</span>
            </div>

            <div style={{ ...detailRowStyle, borderBottom: 'none', marginBottom: 0 }}>
              <span style={detailLabelStyle}>Vehicle</span>
              <span style={detailValueStyle}>{driver.vehicle_number || 'N/A'}</span>
            </div>

            <div style={buttonGroupStyle}>
              <button
                style={buttonStyle('approve')}
                onClick={() => handleApprove(driver.id, driver.name)}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#15803d')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#16a34a')}
              >
                ✅ Approve
              </button>
              <button
                style={buttonStyle('reject')}
                onClick={() => {
                  setRejectTarget({ id: driver.id, name: driver.name })
                  setRejectReason('')
                }}
                onMouseEnter={(e) => (e.target.style.backgroundColor = '#b91c1c')}
                onMouseLeave={(e) => (e.target.style.backgroundColor = '#dc2626')}
              >
                ❌ Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DriverApprovals
