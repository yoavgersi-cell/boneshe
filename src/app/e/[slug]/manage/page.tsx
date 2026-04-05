import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { formatHebrewDate, formatHebrewTime } from '@/lib/utils'
import ManageClient from './ManageClient'

export default async function ManagePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!event) notFound()
  if (event.creator_id !== user.id) redirect('/dashboard')

  const { data: rsvps } = await supabase
    .from('rsvps')
    .select('*, item_claims(*, items(name, type))')
    .eq('event_id', event.id)
    .order('created_at')

  const { data: items } = await supabase
    .from('items')
    .select('*, item_claims(*, rsvps(name, email))')
    .eq('event_id', event.id)
    .order('position')

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <a href="/dashboard" className="text-gray-500 hover:text-gray-700 text-sm">→ דשבורד</a>
          <h1 className="text-lg font-bold text-indigo-700">ניהול אירוע</h1>
          <div></div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Event header */}
        <div className="bg-indigo-600 text-white rounded-2xl p-5 mb-6">
          <h2 className="text-xl font-bold mb-2">{event.title}</h2>
          <div className="flex flex-wrap gap-3 text-sm text-white/80">
            {event.date && <span>📅 {formatHebrewDate(event.date)}</span>}
            {event.time && <span>🕐 {formatHebrewTime(event.time)}</span>}
            {event.location && <span>📍 {event.location}</span>}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              event.status === 'open' ? 'bg-green-400/30 text-green-100' : 'bg-red-400/30 text-red-100'
            }`}>
              {event.status === 'open' ? 'פתוח לרישום' : 'סגור לרישום'}
            </span>
          </div>
        </div>

        <ManageClient
          event={event}
          initialRsvps={rsvps || []}
          initialItems={items || []}
          eventUrl={`${appUrl}/e/${slug}`}
        />
      </main>
    </div>
  )
}
