import { createEvent, type EventAttributes, type DurationObject } from 'ics'
import type { Event } from './types'

export function generateIcs(event: Event, attendeeName: string, guestCount: number, itemsSummary?: string): Buffer | null {
  const now = new Date()

  let dtstart: EventAttributes['start']
  let duration: DurationObject

  if (event.date) {
    const [year, month, day] = event.date.split('-').map(Number)
    if (event.time) {
      const [hours, minutes] = event.time.split(':').map(Number)
      dtstart = [year, month, day, hours, minutes]
      duration = { hours: 2 }
    } else {
      dtstart = [year, month, day]
      duration = { days: 1 }
    }
  } else {
    const y = now.getFullYear()
    const m = now.getMonth() + 1
    const d = now.getDate()
    dtstart = [y, m, d]
    duration = { days: 1 }
  }

  let description = `שלום ${attendeeName},\n`
  description += `אישרת הגעה ל${event.title}`
  if (guestCount > 1) description += ` עם עוד ${guestCount - 1} אנשים`
  description += '.'
  if (event.message) description += `\n\n${event.message}`
  if (itemsSummary) description += `\n\nאתה מביא: ${itemsSummary}`

  const eventAttr: EventAttributes = {
    title: event.title,
    start: dtstart,
    duration,
    location: event.location || undefined,
    description,
    status: 'CONFIRMED',
    busyStatus: 'BUSY',
  }

  const { error, value } = createEvent(eventAttr)
  if (error || !value) return null

  return Buffer.from(value, 'utf-8')
}
