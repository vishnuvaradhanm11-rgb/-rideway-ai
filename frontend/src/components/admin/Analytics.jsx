import React, { useState, useEffect } from 'react'
import { getRides, getAllBookings } from '../../api/axios'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, Area, AreaChart, PieChart, Pie, Cell
} from 'recharts'

const normalizeRidesByStatus = (rawStatus) => {
  if (Array.isArray(rawStatus)) {
    // Convert from {status, count} to {name, value} for Pie chart
    return rawStatus.map(item => ({
      name: item.status || 'Unknown',
      value: item.count || 0
    }))
  }

  return Object.entries(rawStatus || {}).map(([name, value]) => ({
    name,
    value
  }))
}

const Analytics = () => {
  const [analyticsData, setAnalyticsData] = useState({
    totalRides: 0,
    totalBookings: 0,
    successRate: 0,
    topRoutes: [],
    revenueByDriver: []
  })
  const [chartData, setChartData] = useState({
    bookingsByDay: [],
    revenueByDay: [],
    ridesByStatus: [],
    topRoutes: [],
    driverActivity: []
  })
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    fetchAnalytics()
    fetchChartData()
    
    // Refresh chart data every 30 seconds for real-time updates
    const chartRefreshInterval = setInterval(() => {
      fetchChartData()
    }, 30000)
    
    return () => clearInterval(chartRefreshInterval)
  }, [])

  const fetchAnalytics = async () => {
    try {
      const rides = await getRides()
      const bookings = await getAllBookings()

      // Calculate top routes
      const routeMap = {}
      bookings.forEach((booking) => {
        const route = `${booking.pickup} → ${booking.dropoff}`
        routeMap[route] = (routeMap[route] || 0) + 1
      })
      const topRoutes = Object.entries(routeMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([route, count]) => ({ route, count }))

      // Calculate revenue by driver
      const driverRevenueMap = {}
      rides.forEach((ride) => {
        const bookedCount = bookings.filter((b) => b.ride_id === ride.id).length
        const revenue = (ride.fare_estimate || 0) * bookedCount
        driverRevenueMap[ride.driver_name] = (driverRevenueMap[ride.driver_name] || 0) + revenue
      })
      const revenueByDriver = Object.entries(driverRevenueMap)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([driver, revenue]) => ({ driver, revenue }))

      setAnalyticsData({
        totalRides: rides.length,
        totalBookings: bookings.length,
        successRate: rides.length > 0 ? (bookings.length / rides.length * 100).toFixed(1) : 0,
        topRoutes,
        revenueByDriver
      })
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch analytics'
      setErrorMsg(errMsg)
    }
  }

  const fetchChartData = async () => {
    try {
      // Fetch revenue daily data
      const revenueRes = await fetch('http://localhost:8000/admin/analytics/revenue-daily')
      const revenueData = revenueRes.ok ? await revenueRes.json() : []
      console.log('Revenue daily response status:', revenueRes.status)
      console.log('Revenue daily data:', revenueData)

      // Fetch ride status data
      const statusRes = await fetch('http://localhost:8000/admin/analytics/ride-status')
      const statusData = statusRes.ok ? await statusRes.json() : []
      console.log('Ride status response status:', statusRes.status)
      console.log('Ride status data:', statusData)

      // Also fetch the main analytics for other data
      const analyticsRes = await fetch('http://localhost:8000/admin/analytics')
      const analyticsFullData = analyticsRes.ok ? await analyticsRes.json() : {}
      console.log('Analytics response status:', analyticsRes.status)
      console.log('Analytics full data:', analyticsFullData)

      const ridesByStatusArray = normalizeRidesByStatus(statusData)
      console.log('Normalized rides by status:', ridesByStatusArray)

      const finalChartData = {
        bookingsByDay: Array.isArray(analyticsFullData?.bookingsByDay) ? analyticsFullData.bookingsByDay : [],
        revenueByDay: Array.isArray(revenueData) ? revenueData : [],
        ridesByStatus: ridesByStatusArray,
        topRoutes: Array.isArray(analyticsFullData?.topRoutes) ? analyticsFullData.topRoutes : [],
        driverActivity: Array.isArray(analyticsFullData?.driverActivity) ? analyticsFullData.driverActivity : []
      }
      console.log('Final chart data to be set in state:', finalChartData)
      
      setChartData(finalChartData)
    } catch (err) {
      console.error('Failed to fetch chart data:', err)
      setErrorMsg(`Failed to load analytics: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading analytics...</p>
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
            marginBottom: '24px',
            fontSize: '14px'
          }}
        >
          {String(errorMsg)}
        </div>
      )}

      {/* Summary Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '32px'
        }}
      >
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #2563eb'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Rides</p>
          <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: '#2563eb', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {analyticsData.totalRides}
          </p>
        </div>

        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #16a34a'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Bookings</p>
          <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: '#16a34a', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {analyticsData.totalBookings}
          </p>
        </div>

        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            borderLeft: '4px solid #7c3aed'
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: '600', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Success Rate</p>
          <p style={{ margin: 0, fontSize: '28px', fontWeight: '700', color: '#7c3aed', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            {analyticsData.successRate}%
          </p>
        </div>
      </div>

      {/* Revenue per Day and Ride Status Charts */}
      <div style={{ display: 'flex', gap: '24px', marginBottom: '24px' }}>
        {/* Revenue per Day Chart */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            flex: 1,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            Revenue per Day (Last 14 Days)
          </h3>
          {!Array.isArray(chartData.revenueByDay) || chartData.revenueByDay.length === 0 ? (
            <p style={{ color: '#64748b', margin: 0 }}>No revenue data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData.revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(date) => {
                    const dt = new Date(date + 'T00:00:00');
                    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                  }}
                />
                <YAxis 
                  tickFormatter={(value) => '₹' + value}
                />
                <Tooltip formatter={(value) => [`₹${value}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#16a34a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Ride Status Breakdown Chart */}
        <div
          style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            flex: 1,
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
          }}
        >
          <h3 style={{ margin: '0 0 16px 0', fontSize: '18px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
            Ride Status Breakdown
          </h3>
          {(!Array.isArray(chartData.ridesByStatus) || chartData.ridesByStatus.length === 0) ? (
            <p style={{ color: '#64748b', margin: 0 }}>No status data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={chartData.ridesByStatus}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {chartData.ridesByStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={['#2563eb', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed'][index % 5]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Revenue by Driver */}
      <div
        style={{
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}
      >
        <h3 style={{ margin: '0 0 16px 0', fontSize: '20px', fontWeight: '700', color: '#111827', fontFamily: "'Poppins', -apple-system, sans-serif" }}>
          Revenue by Driver
        </h3>

        {analyticsData.revenueByDriver.length === 0 ? (
          <p style={{ color: '#64748b', margin: 0 }}>No revenue data available</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse'
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '8px', textAlign: 'left', fontFamily: "'Poppins', -apple-system, sans-serif", fontSize: '11px', fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Driver Name
                  </th>
                  <th style={{ padding: '8px', textAlign: 'right', fontFamily: "'Poppins', -apple-system, sans-serif", fontSize: '11px', fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Total Revenue
                  </th>
                  <th style={{ padding: '8px', textAlign: 'right', fontFamily: "'Poppins', -apple-system, sans-serif", fontSize: '11px', fontWeight: '600', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {analyticsData.revenueByDriver.map((item, idx) => {
                  const totalRevenue = analyticsData.revenueByDriver.reduce((sum, d) => sum + d.revenue, 0)
                  const percentage = totalRevenue > 0 ? ((item.revenue / totalRevenue) * 100).toFixed(1) : 0

                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px 8px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', fontWeight: '500' }}>
                        {item.driver}
                      </td>
                        <td style={{ padding: '10px 8px', fontFamily: "'Poppins', -apple-system, sans-serif", fontSize: '14px', textAlign: 'right', color: '#16a34a', fontWeight: '700' }}>
                        ₹{item.revenue.toFixed(0)}
                      </td>
                        <td style={{ padding: '10px 8px', fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', textAlign: 'right', color: '#374151' }}>
                        {percentage}%
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default Analytics
