import React, { useEffect, useState } from 'react'
import { getDriverSummary } from '../../api/axios'

const DriverDebugPanel = () => {
  const [summary, setSummary] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    let mounted = true
    const fetchSummary = async () => {
      try {
        const data = await getDriverSummary()
        if (mounted) {
          setSummary(data)
          setErrorMsg('')
        }
      } catch (err) {
        const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to load driver summary'
        if (mounted) {
          setErrorMsg(errMsg)
          setSummary(null)
        }
      }
    }

    fetchSummary()
    return () => {
      mounted = false
    }
  }, [])

  if (errorMsg) {
    return (
      <div style={{
        background: '#fff7ed',
        border: '1px solid #fdba74',
        color: '#9a3412',
        padding: '12px 16px',
        borderRadius: '10px',
        marginBottom: '16px',
        fontSize: '12px'
      }}>
        Driver Debug: {String(errorMsg)}
      </div>
    )
  }

  if (!summary) {
    return null
  }

  const counts = summary.counts || {}

  return (
    <div style={{
      background: '#f8fafc',
      border: '1px dashed #94a3b8',
      padding: '12px 16px',
      borderRadius: '10px',
      marginBottom: '16px',
      fontSize: '12px',
      color: '#334155'
    }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        <div><strong>Driver ID:</strong> {summary.driver_id ?? 'N/A'}</div>
        <div><strong>User ID:</strong> {summary.user_id ?? 'N/A'}</div>
        <div><strong>Name:</strong> {summary.driver_name ?? 'N/A'}</div>
        <div><strong>Filter:</strong> {summary.filter ?? 'N/A'}</div>
        <div><strong>Rides:</strong> {counts.rides ?? 0}</div>
        <div><strong>Bookings:</strong> {counts.bookings ?? 0}</div>
        <div><strong>Payments:</strong> {counts.payments ?? 0}</div>
      </div>
    </div>
  )
}

export default DriverDebugPanel
