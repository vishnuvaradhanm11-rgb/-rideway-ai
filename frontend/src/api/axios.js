import axios from 'axios'

const axiosInstance = axios.create({
  baseURL: 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor - adds auth token to headers
axiosInstance.interceptors.request.use(
  (config) => {
    // Add auth token if it exists
    const token = localStorage.getItem('rideway_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (process.env.NODE_ENV === 'development') {
      console.log('API Request:', config.url)
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor - converts all errors to consistent format
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.response?.data?.message || error.message || 'Request failed'
    if (process.env.NODE_ENV === 'development') {
      console.error('API Error:', message)
    }
    return Promise.reject(new Error(message))
  }
)

// Driver API functions
const getDrivers = () => axiosInstance.get('/drivers/').then(r => r.data)
const createDriver = (data) => axiosInstance.post('/drivers/', data).then(r => r.data)
const registerDriver = (data) => axiosInstance.post('/drivers/', data).then(r => r.data)
const getCurrentUser = () => axiosInstance.get('/auth/me').then(r => r.data)

// Driver Portal API functions
const getDriverRides = () => axiosInstance.get('/api/driver/rides').then(r => r.data)
const getDriverBookings = () => axiosInstance.get('/api/driver/bookings').then(r => r.data)
const getDriverEarnings = () => axiosInstance.get('/api/driver/earnings').then(r => r.data)
const getDriverEarningsChart = () => axiosInstance.get('/api/driver/earnings/chart').then(r => r.data)
const getDriverSummary = () => axiosInstance.get('/api/driver/summary').then(r => r.data)
const getDriverReviews = () => axiosInstance.get('/api/driver/reviews').then(r => r.data)
const getDriverRating = (driverId) => axiosInstance.get(`/api/drivers/${driverId}/rating`).then(r => r.data)
const createReview = (data) => axiosInstance.post('/api/reviews', data).then(r => r.data)

// Ride API functions
const getRides = (pickup = null, dropoff = null, minSeats = null) => {
  const params = {}
  if (pickup) params.pickup = pickup
  if (dropoff) params.dropoff = dropoff
  if (minSeats) params.min_seats = minSeats
  return axiosInstance.get('/rides/', { params }).then(r => r.data)
}

const getRideById = (id) => axiosInstance.get(`/rides/${id}`).then(r => r.data)
const createRide = (data) => axiosInstance.post('/rides/', data).then(r => r.data)
const deleteRide = (id) => axiosInstance.delete(`/rides/${id}`).then(r => r.data)

// Booking API functions
const bookRide = (rideId, data) => axiosInstance.post(`/rides/${rideId}/book`, data).then(r => r.data)
const cancelBooking = (rideId, bookingId) => axiosInstance.post(`/rides/${rideId}/cancel/${bookingId}`).then(r => r.data)
const getAllBookings = () => axiosInstance.get('/rides/bookings/all').then(r => r.data)
const getTrackingLocations = () => axiosInstance.get('/tracking/locations').then(r => r.data)

// Assistant/Chat API functions
const sendChatMessage = (message, history = [], sessionId = 'default', systemPromptPrefix = null) =>
  axiosInstance
    .post('/assistant/chat', {
      message,
      history,
      session_id: sessionId,
      system_prompt_prefix: systemPromptPrefix
    })
    .then(r => r.data)

const getPassengerContext = () => axiosInstance.get('/api/passenger/context').then(r => r.data)

const getDemandData = () => axiosInstance.get('/assistant/demand').then(r => r.data)
const searchRides = (query) => axiosInstance.get('/assistant/search', { params: { q: query } }).then(r => r.data)
const getAnalytics = () => axiosInstance.get('/assistant/analytics').then(r => r.data)

// Voice API functions
const processVoice = (audioBlob) => {
  const formData = new FormData()
  formData.append('audio_file', audioBlob, 'recording.wav')
  return axiosInstance.post('/voice/process', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data)
}

export {
  getDrivers,
  createDriver,
  registerDriver,
  getCurrentUser,
  getDriverRides,
  getDriverBookings,
  getDriverEarnings,
  getDriverEarningsChart,
  getDriverSummary,
  getDriverReviews,
  getDriverRating,
  createReview,
  getRides,
  getRideById,
  createRide,
  deleteRide,
  bookRide,
  cancelBooking,
  getAllBookings,
  getTrackingLocations,
  sendChatMessage,
  getPassengerContext,
  getDemandData,
  searchRides,
  getAnalytics,
  processVoice
}
export default axiosInstance
