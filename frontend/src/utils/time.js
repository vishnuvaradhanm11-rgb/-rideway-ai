/**
 * Shared time formatting utilities for consistent display across all portals
 * All time display must go through these two functions only.
 */

/**
 * Format UTC timestamp to IST (Indian Standard Time - UTC+5:30)
 * @param {string} utcString - ISO 8601 UTC timestamp
 * @returns {string} Formatted as "25 Apr 2026, 03:23 pm"
 */
export function formatIST(utcString) {
  if (!utcString) return '—'
  try {
    const d = new Date(utcString)
    if (isNaN(d)) return utcString // return as-is if unparseable
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  } catch (e) {
    console.warn('Failed to parse timestamp:', utcString, e)
    return utcString
  }
}

/**
 * Calculate relative time from UTC timestamp (e.g., "2h ago", "1d ago")
 * Uses browser local time comparison — always correct regardless of timezone
 * @param {string} utcString - ISO 8601 UTC timestamp
 * @returns {string} Relative time like "2m ago", "3h ago", "1d ago"
 */
export function timeAgo(utcString) {
  if (!utcString) return ''
  try {
    const diffMs = Date.now() - new Date(utcString).getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return mins + 'm ago'
    if (mins < 1440) return Math.floor(mins / 60) + 'h ago'
    return Math.floor(mins / 1440) + 'd ago'
  } catch (e) {
    console.warn('Failed to calculate time ago:', utcString, e)
    return ''
  }
}

/**
 * Format booking timestamp (alias for formatIST for semantic clarity)
 * @param {string} utcString - ISO 8601 UTC timestamp
 * @returns {string} Formatted as "25 Apr 2026, 03:23 pm"
 */
export function formatBookingTime(utcString) {
  return formatIST(utcString)
}

/**
 * Format departure time (alias for formatIST for semantic clarity)
 * @param {string} utcString - ISO 8601 UTC timestamp
 * @returns {string} Formatted as "25 Apr 2026, 03:23 pm"
 */
export function formatDeparture(utcString) {
  return formatIST(utcString)
}
