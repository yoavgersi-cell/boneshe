import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { formatHebrewDate, formatHebrewTime } from '@/lib/utils'
import RsvpClient from './RsvpClient'

export default async function EventPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!event) notFound()

  const { data: items } = await supabase
    .from('items')
    .select('*, item_claims(*)')
    .eq('event_id', event.id)
    .order('position')

  const { data: rsvps } = await supabase
    .from('rsvps')
    .select('guest_count')
    .eq('event_id', event.id)
    .is('cancelled_at', null)

  const confirmedCount = (rsvps || []).reduce((sum, r) => sum + r.guest_count, 0)

  const typeLabel: Record<string, string> = {
    now: 'עכשיו',
    planned: 'נקבע',
  }

  const isClosed = event.status === 'closed'
  const isDeadlinePassed = event.rsvp_deadline && new Date(event.rsvp_deadline) < new Date()
  const isFull = event.max_guests && confirmedCount >= event.max_guests

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gray-900 text-white px-4 pt-8 pb-6">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded font-medium tracking-wide uppercase">
              {typeLabel[event.type] ?? event.type}
            </span>
            {event.has_items && (
              <span className="text-xs bg-white/10 text-white/70 px-2 py-0.5 rounded font-medium">
                מביאים משהו
              </span>
            )}
            {isClosed && (
              <span className="text-xs bg-red-500/70 text-white px-2 py-0.5 rounded font-medium">סגור</span>
            )}
          </div>

          <h1 className="text-2xl font-bold leading-tight mb-4">{event.title}</h1>

          <div className="flex flex-col gap-2 text-sm text-white/80">
            {event.date && (
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 opacity-60 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="4" width="18" height="18" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                <span>{formatHebrewDate(event.date)}</span>
              </div>
            )}
            {event.time && (
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 opacity-60 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 3" />
                </svg>
                <span>{formatHebrewTime(event.time)}</span>
              </div>
            )}
            {event.location && (
              <div className="flex items-center gap-2.5">
                <svg className="w-4 h-4 opacity-60 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M12 21C12 21 5 13.5 5 8.5a7 7 0 0114 0c0 5-7 12.5-7 12.5z" />
                  <circle cx="12" cy="8.5" r="2.5" />
                </svg>
                <span>{event.location}</span>
              </div>
            )}
          </div>

          {event.message && (
            <p className="mt-4 text-sm text-white/70 border-r-2 border-white/20 pr-3">
              {event.message}
            </p>
          )}

          {event.show_guest_list && confirmedCount > 0 && (
            <div className="mt-4 text-sm text-white/60 flex items-center gap-1.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
              </svg>
              <span><span id="confirmed-count">{confirmedCount}</span> אישרו הגעה</span>
            </div>
          )}
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-lg mx-auto px-4 pb-32">
        {isClosed ? (
          <div className="mt-8 bg-gray-50 rounded-2xl p-6 text-center">
            <svg className="w-10 h-10 mx-auto text-gray-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">האירוע נסגר לרישום</h2>
            <p className="text-gray-500 text-sm">ההרשמה לאירוע זה הסתיימה.</p>
          </div>
        ) : isDeadlinePassed ? (
          <div className="mt-8 bg-gray-50 rounded-2xl p-6 text-center">
            <svg className="w-10 h-10 mx-auto text-gray-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" />
            </svg>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">פג תוקף ההרשמה</h2>
            <p className="text-gray-500 text-sm">הדדליין להרשמה עבר.</p>
          </div>
        ) : isFull ? (
          <div className="mt-8 bg-gray-50 rounded-2xl p-6 text-center">
            <svg className="w-10 h-10 mx-auto text-gray-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">האירוע מלא</h2>
            <p className="text-gray-500 text-sm">הגיע למקסימום האורחים.</p>
          </div>
        ) : (
          <RsvpClient
            event={event}
            items={items || []}
            initialConfirmedCount={confirmedCount}
          />
        )}
      </div>
    </div>
  )
}
