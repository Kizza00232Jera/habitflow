/**
 * Calculate the Unix timestamp (seconds) at which a reminder should fire.
 *
 * @param {string} taskDate   - 'YYYY-MM-DD'
 * @param {string|null} startTime - 'HH:MM' or null
 * @param {string} offsetKey  - '15min'|'1hour'|'3hours'|'1day'|'morning'|'2days'|'3days'
 * @returns {number|null} Unix seconds, or null if the combination is invalid
 */
export function calcFireTimestamp(taskDate, startTime, offsetKey) {
  if (!taskDate) return null

  // Time-based offsets — only valid when startTime is set
  if (startTime && ['15min', '1hour', '3hours', '1day'].includes(offsetKey)) {
    const taskDt = new Date(`${taskDate}T${startTime}`)
    if (isNaN(taskDt.getTime())) return null

    const offsets = {
      '15min':  15 * 60 * 1000,
      '1hour':  60 * 60 * 1000,
      '3hours': 3 * 60 * 60 * 1000,
      '1day':   24 * 60 * 60 * 1000,
    }
    return Math.floor((taskDt.getTime() - offsets[offsetKey]) / 1000)
  }

  // Date-based offsets — used when no startTime
  const base = new Date(`${taskDate}T08:00`)
  if (isNaN(base.getTime())) return null

  if (offsetKey === 'morning') return Math.floor(base.getTime() / 1000)
  if (offsetKey === '1day')    return Math.floor((base.getTime() - 1 * 24 * 60 * 60 * 1000) / 1000)
  if (offsetKey === '2days')   return Math.floor((base.getTime() - 2 * 24 * 60 * 60 * 1000) / 1000)
  if (offsetKey === '3days')   return Math.floor((base.getTime() - 3 * 24 * 60 * 60 * 1000) / 1000)

  return null
}
