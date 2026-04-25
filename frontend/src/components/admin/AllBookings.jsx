import React, { useState, useEffect } from 'react'
import { getAllBookings, getRides } from '../../api/axios'
import { formatIST } from '../../utils/timeUtils'

const AllBookings = () => {
  const [bookings, setBookings] = useState([])
  const [rides, setRides] = useState({})
  const [filteredBookings, setFilteredBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterBookings()
  }, [bookings, searchTerm, statusFilter, dateFrom, dateTo])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [bookingsData, ridesData] = await Promise.all([getAllBookings(), getRides()])

      // Create rides map for lookup
      const ridesMap = {}
      ridesData.forEach((ride) => {
        ridesMap[ride.id] = ride
      })

      setBookings(bookingsData)
      setRides(ridesMap)
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch data'
      setErrorMsg(errMsg)
      setBookings([])
    } finally {
      setLoading(false)
    }
  }

  const filterBookings = () => {
    let filtered = bookings

    if (searchTerm) {
      filtered = filtered.filter((b) =>
        b.user_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.pickup?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.dropoff?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((b) => b.status === statusFilter || statusFilter === 'all')
    }

    if (dateFrom) {
      filtered = filtered.filter((b) => {
        const bookedDate = new Date(b.booked_at || '').toISOString().split('T')[0]
        return bookedDate >= dateFrom
      })
    }

    if (dateTo) {
      filtered = filtered.filter((b) => {
        const bookedDate = new Date(b.booked_at || '').toISOString().split('T')[0]
        return bookedDate <= dateTo
      })
    }

    // Sort by booked_at date in descending order (most recent first)
    filtered.sort((a, b) => {
      const dateA = new Date(a.booked_at || 0).getTime()
      const dateB = new Date(b.booked_at || 0).getTime()
      return dateB - dateA
    })
    setFilteredBookings(filtered)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading bookings...</p>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      {errorMsg && (
        <div
          style={{
            background: '#fee2e2',
            color: '#991b1b',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '14px'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {/* Filters */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '16px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px'
        }}
      >
        <input
          type="text"
          placeholder="Search by passenger or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px',
            background: 'white'
          }}
        >
          <option value="all">All Status</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
          placeholder="From Date"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          style={{
            padding: '10px 12px',
            border: '1px solid #e2e8f0',
            borderRadius: '6px',
            fontSize: '14px'
          }}
          placeholder="To Date"
        />
      </div>

      {/* Bookings Table */}
      {filteredBookings.length === 0 ? (
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '32px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <p style={{ color: '#64748b' }}>No bookings found.</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              background: 'white',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}
          >
            <thead>
              <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  ID
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Passenger
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Pickup
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Dropoff
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Booked At
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Created
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontWeight: '600', fontSize: '11px', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking, idx) => (
                <tr
                  key={booking.id}
                  style={{
                    borderBottom: idx < filteredBookings.length - 1 ? '1px solid #e2e8f0' : 'none',
                    background: idx % 2 === 0 ? 'white' : '#f8fafc'
                  }}
                >
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', fontWeight: '600', color: '#111827' }}>
                    #{booking.id}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.user_name}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.pickup || '-'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {booking.dropoff || '-'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {formatIST(booking.booked_at) || '-'}
                  </td>
                  <td style={{ padding: '12px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151' }}>
                    {formatIST(booking.created_at) || '-'}
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span
                      style={{
                        background: '#dcfce7',
                        color: '#166534',
                        padding: '4px 12px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 'bold'
                      }}
                    >
                      Confirmed
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default AllBookings
