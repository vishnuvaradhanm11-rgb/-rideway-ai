import React, { useState, useEffect } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer
} from 'recharts'
import { getDemandData, getAnalytics } from '../api/axios'
import './DemandChart.css'

const DemandChart = () => {
  const [demandData, setDemandData] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([getDemandData(), getAnalytics()])
      .then(([demand, anal]) => {
        setDemandData(demand)
        setAnalytics(anal)
        setLoading(false)
      })
      .catch((err) => {
        setError('Failed to load analytics. Is the backend running?')
        setLoading(false)
      })
  }, [])

  // Calculate top 3 hours
  const top3Hours = [...demandData]
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 3)
    .map((d) => d.hour)

  if (loading) {
    return (
      <div className="demand-chart-container">
        <div style={{ textAlign: 'center', padding: '60px', color: '#6b7280' }}>
          Loading analytics...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="demand-chart-container">
        <div style={{ color: '#ef4444', background: '#fee2e2', padding: '16px', borderRadius: '6px' }}>
          {error}
        </div>
      </div>
    )
  }

  return (
    <div className="demand-chart-container">
      {/* Page Title */}
      <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 3v18h18"/>
          <rect x="7" y="12" width="3" height="6"/>
          <rect x="12" y="9" width="3" height="9"/>
          <rect x="17" y="6" width="3" height="12"/>
        </svg>
        Demand Analytics
      </h1>

      {/* KPI Cards */}
      <div className="kpi-cards">
        <div className="kpi-card">
          <div className="kpi-value" style={{ color: '#2563eb' }}>
            {analytics?.total_rides ?? 0}
          </div>
          <div className="kpi-label">Total Rides</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-value" style={{ color: '#16a34a' }}>
            {analytics?.total_bookings ?? 0}
          </div>
          <div className="kpi-label">Total Bookings</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-value" style={{ color: '#f59e0b' }}>
            {((analytics?.booking_success_rate ?? 0) * 100).toFixed(1)}%
          </div>
          <div className="kpi-label">Booking Rate</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-value" style={{ color: '#8b5cf6' }}>
            {analytics?.available_seats_remaining ?? 0}
          </div>
          <div className="kpi-label">Seats Available</div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="chart-section">
        <h2 className="chart-title">Booking Demand by Hour of Day</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={demandData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="hour"
              label={{ value: 'Hour (24h)', position: 'insideBottom', offset: -5 }}
            />
            <YAxis label={{ value: 'Bookings', angle: -90, position: 'insideLeft' }} />
            <Tooltip
              formatter={(value) => [value, 'Bookings']}
              labelFormatter={(label) => `Hour: ${label}:00`}
            />
            <Bar dataKey="bookings">
              {demandData.map((entry, idx) => (
                <Cell
                  key={`cell-${idx}`}
                  fill={top3Hours.includes(entry.hour) ? '#2563eb' : '#93c5fd'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Cities Section */}
      <div className="top-cities-section">
        <div className="cities-column">
          <h3 className="cities-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z"/>
              <circle cx="12" cy="10" r="2"/>
            </svg>
            Top Pickup Cities
          </h3>
          {analytics?.top_pickup_cities && analytics.top_pickup_cities.length > 0 ? (
            analytics.top_pickup_cities.map((city, idx) => (
              <div key={idx} className="city-row">
                {idx + 1}. {city.city} ({city.count} rides)
              </div>
            ))
          ) : (
            <div className="city-row">No data available</div>
          )}
        </div>

        <div className="cities-column">
          <h3 className="cities-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h12"/>
              <path d="M14 4v6"/>
              <path d="M4 10h12"/>
              <path d="M4 10v10"/>
              <path d="M16 10l4 2v8"/>
            </svg>
            Top Dropoff Cities
          </h3>
          {analytics?.top_dropoff_cities && analytics.top_dropoff_cities.length > 0 ? (
            analytics.top_dropoff_cities.map((city, idx) => (
              <div key={idx} className="city-row">
                {idx + 1}. {city.city} ({city.count} rides)
              </div>
            ))
          ) : (
            <div className="city-row">No data available</div>
          )}
        </div>
      </div>

      {/* Footer Text */}
      <p className="footer-text">
        Booking patterns derived from historical data. Blue bars = peak demand hours — optimal
        times to offer rides.
      </p>
    </div>
  )
}

export default DemandChart
