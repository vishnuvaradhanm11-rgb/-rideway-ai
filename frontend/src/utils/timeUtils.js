// Re-export from the centralized time utility for backward compatibility
// All time display must go through the functions from time.js

import { formatIST, timeAgo as timeAgoUtil, formatBookingTime, formatDeparture } from './time'

/**
 * Alias for formatIST (backward compatibility)
 * Convert UTC timestamp to IST (Indian Standard Time - UTC+5:30)
 */
export function toIST(utcString) {
  const result = formatIST(utcString)
  // Maintain backward compatibility: return 'N/A' instead of '—' when empty
  return result === '—' ? 'N/A' : result
}

/**
 * Calculate relative time from UTC timestamp (e.g., "2h ago", "1d ago")
 * Uses local system time for comparison, which works correctly regardless of timezone
 */
export function timeAgo(utcString) {
  if (!utcString) return 'N/A'
  const result = timeAgoUtil(utcString)
  return result || 'N/A'
}

/**
 * Format departure time with IST conversion
 */
export { formatDeparture }

/**
 * Format booking timestamp with IST conversion
 */
export { formatBookingTime }

// Re-export the main function for new code
export { formatIST }