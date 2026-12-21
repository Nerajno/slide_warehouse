/**
 * Year of an ISO date string, read from the string itself. Parsing a
 * date-only string with `new Date()` treats it as UTC midnight, which is
 * still the previous year west of UTC ("2020-01-01" -> 2019 in New York).
 */
export const yearOf = (d?: string): string => {
  if (!d) return ''
  return d.slice(0, 4)
}
