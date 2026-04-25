import React, { useState, useEffect } from 'react'
import axiosInstance, { getDriverReviews } from '../../api/axios'
import { toIST } from '../../utils/timeUtils'

const Reviews = () => {
  const [reviewsData, setReviewsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState(null)

  useEffect(() => {
    fetchReviews()
  }, [])

  const fetchReviews = async () => {
    setLoading(true)
    try {
      const data = await getDriverReviews()
      setReviewsData(data)
      setErrorMsg(null)
    } catch (err) {
      const errMsg = err?.response?.data?.detail || err?.message || String(err) || 'Failed to fetch reviews'
      setErrorMsg(errMsg)
      setReviewsData(null)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '32px' }}>
        <p>Loading reviews...</p>
      </div>
    )
  }

  if (errorMsg) {
    return (
      <div style={{
        background: '#fee2e2',
        color: '#991b1b',
        padding: '16px',
        borderRadius: '8px',
        marginBottom: '16px',
        fontSize: '14px'
      }}>
        {errorMsg}
      </div>
    )
  }

  if (!reviewsData || reviewsData.total_reviews === 0) {
    return (
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '32px',
        textAlign: 'center',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <p style={{ color: '#64748b' }}>No reviews yet. Complete rides to receive feedback from passengers!</p>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: "'Inter', -apple-system, sans-serif", fontSize: '14px', color: '#374151', lineHeight: 1.6 }}>
      {/* Rating Summary */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '24px',
        marginBottom: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '16px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>
            {reviewsData.average_rating || 'N/A'}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>Average Rating</div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '4px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <span
                key={star}
                style={{
                  fontSize: '16px',
                  color: star <= (reviewsData.average_rating || 0) ? '#fbbf24' : '#e5e7eb'
                }}
              >
                ★
              </span>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937' }}>
            {reviewsData.total_reviews}
          </div>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>Total Reviews</div>
        </div>

        {/* Rating Breakdown */}
        <div style={{ gridColumn: 'span 2' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: '600', color: '#1f2937' }}>
            Rating Breakdown
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = reviewsData.rating_breakdown[rating.toString()] || 0
              const percentage = reviewsData.total_reviews > 0 ? (count / reviewsData.total_reviews) * 100 : 0
              return (
                <div key={rating} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ minWidth: '20px', fontSize: '12px', color: '#6b7280' }}>
                    {rating}★
                  </span>
                  <div style={{
                    flex: 1,
                    height: '8px',
                    background: '#e5e7eb',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${percentage}%`,
                      height: '100%',
                      background: '#fbbf24',
                      borderRadius: '4px'
                    }} />
                  </div>
                  <span style={{ minWidth: '20px', fontSize: '12px', color: '#6b7280', textAlign: 'right' }}>
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Individual Reviews */}
      <div style={{ display: 'grid', gap: '16px' }}>
        {reviewsData.reviews.map((review) => (
          <div
            key={review.id}
            style={{
              background: 'white',
              borderRadius: '12px',
              padding: '20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              border: '1px solid #e2e8f0'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px' }}>
                  {review.passenger_name}
                </div>
                <div style={{ fontSize: '14px', color: '#6b7280' }}>
                  {review.route}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <span
                      key={star}
                      style={{
                        fontSize: '16px',
                        color: star <= review.rating ? '#fbbf24' : '#e5e7eb'
                      }}
                    >
                      ★
                    </span>
                  ))}
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#1f2937', marginLeft: '8px' }}>
                    {review.rating}/5
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                  {toIST(review.created_at)}
                </div>
              </div>
            </div>

            {review.comment && (
              <div style={{
                background: '#f8fafc',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '14px',
                color: '#374151',
                border: '1px solid #e2e8f0'
              }}>
                "{review.comment}"
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Reviews