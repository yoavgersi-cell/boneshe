import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatHebrewDate } from '@/lib/utils'
import type { Event } from '@/lib/types'
import DashboardActions from './DashboardActions'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: events } = await supabase
    .from('events')
    .select(`
      *,
      rsvps(id, guest_count, cancelled_at),
      items(id, item_claims(id))
    `)
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })

  const eventsList = (events || []) as (Event & {
    rsvps: { id: string; guest_count: number; cancelled_at: string | null }[]
    items: { id: string; item_claims: { id: string }[] }[]
  })[]

  const typeLabel: Record<string, string> = {
    now: 'עכשיו',
    planned: 'נקבע',
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">בוא.נשב</h1>
          <DashboardActions userEmail={user.email ?? ''} />
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">האירועים שלי</h2>
          <Link
            href="/create"
            className="bg-gray-900 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg transition-colors text-sm"
          >
            + צור מפגש
          </Link>
        </div>

        {eventsList.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <h3 className="text-lg font-semibold text-gray-700 mb-1">אין אירועים עדיין</h3>
            <p className="text-gray-400 text-sm mb-6">צור את האירוע הראשון שלך ושתף אותו ב-WhatsApp</p>
            <Link
              href="/create"
              className="bg-gray-900 hover:bg-gray-700 text-white font-medium py-3 px-8 rounded-xl transition-colors"
            >
              צור מפגש חדש
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {eventsList.map(event => {
              const activeRsvps = event.rsvps.filter(r => !r.cancelled_at)
              const confirmedCount = activeRsvps.reduce((sum, r) => sum + r.guest_count, 0)
              const totalItems = event.items.length
              const claimedItems = event.items.filter(i => i.item_claims.length > 0).length
              const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
              const eventUrl = `${appUrl}/e/${event.slug}`

              return (
                <div key={event.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 text-base leading-tight truncate">{event.title}</h3>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md font-medium">
                          {typeLabel[event.type] ?? event.type}
                        </span>
                        {event.has_items && (
                          <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-medium">
                            מביאים
                          </span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${
                          event.status === 'open'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-gray-100 text-gray-400'
                        }`}>
                          {event.status === 'open' ? 'פתוח' : 'סגור'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {event.date && (
                    <p className="text-sm text-gray-500 mb-2">{formatHebrewDate(event.date)}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                    <span>{confirmedCount} מגיעים</span>
                    {totalItems > 0 && (
                      <span>{claimedItems}/{totalItems} פריטים</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/e/${event.slug}/manage`}
                      className="flex-1 text-center bg-gray-900 hover:bg-gray-700 text-white font-medium py-2 px-3 rounded-lg text-sm transition-colors"
                    >
                      ניהול
                    </Link>
                    <a
                      href={eventUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-3 rounded-lg text-sm transition-colors"
                    >
                      צפה
                    </a>
                    <button
                      data-copy-url={eventUrl}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-3 rounded-lg text-sm transition-colors"
                    >
                      העתק
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
