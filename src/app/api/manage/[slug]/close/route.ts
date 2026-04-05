import { createClient, createServiceClient } from '@/lib/supabase/server'
import { SummaryEmail } from '@/emails/summary'
import { generateIcs } from '@/lib/ics-utils'
import { Resend } from 'resend'
import { render } from '@react-email/components'
import { NextResponse } from 'next/server'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const supabase = await createClient()
  const serviceSupabase = await createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('slug', slug)
    .single()

  if (!event || event.creator_id !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // Close the event
  await supabase.from('events').update({ status: 'closed' }).eq('id', event.id)

  // Load all active RSVPs
  const { data: rsvps } = await serviceSupabase
    .from('rsvps')
    .select('*, item_claims(*, items(name))')
    .eq('event_id', event.id)
    .is('cancelled_at', null)

  if (!rsvps || rsvps.length === 0) {
    return NextResponse.json({ success: true })
  }

  const totalPeople = rsvps.reduce((sum, r) => sum + r.guest_count, 0)

  // Build full items list (for events with items)
  let fullItemsList: string | null = null
  if (event.has_items) {
    const { data: items } = await serviceSupabase
      .from('items')
      .select('*, item_claims(*, rsvps(name))')
      .eq('event_id', event.id)
      .order('position')

    if (items && items.length > 0) {
      fullItemsList = items
        .map(item => {
          const claimers = (item.item_claims || [])
            .map((c: { rsvps: { name: string }; free_text?: string }) =>
              `${c.rsvps?.name}${c.free_text ? ` (${c.free_text})` : ''}`
            )
            .join(', ')
          return claimers ? `${item.name}: ${claimers}` : `${item.name}: לא נתבע`
        })
        .join('\n')
    }
  }

  // Send summary email to each guest
  const emailPromises = rsvps.map(async (rsvp) => {
    const itemsSummary = rsvp.item_claims?.length
      ? rsvp.item_claims.map((c: { items: { name: string }; free_text?: string }) =>
          `${c.items?.name}${c.free_text ? ` (${c.free_text})` : ''}`
        ).join(', ')
      : null

    const icsBuffer = generateIcs(event, rsvp.name, rsvp.guest_count, itemsSummary ?? undefined)
    const cancelUrl = `${process.env.NEXT_PUBLIC_APP_URL}/cancel/${rsvp.cancel_token}`

    try {
      const emailHtml = await render(
        SummaryEmail({
          guestName: rsvp.name,
          eventTitle: event.title,
          eventDate: event.date,
          eventTime: event.time,
          eventLocation: event.location,
          totalPeople,
          itemsSummary,
          fullItemsList,
          cancelUrl,
        })
      )

      const attachments = icsBuffer
        ? [{ filename: 'event.ics', content: icsBuffer.toString('base64'), contentType: 'text/calendar' }]
        : []

      await resend.emails.send({
        from: 'בוא.נשב <noreply@boneshev.app>',
        to: rsvp.email,
        subject: `האירוע ${event.title} מאושר — להתראות ב${event.date ?? 'קרוב'}`,
        html: emailHtml,
        attachments,
      })
    } catch (e) {
      console.error(`Failed to send summary to ${rsvp.email}:`, e)
    }
  })

  await Promise.allSettled(emailPromises)

  return NextResponse.json({ success: true, emailsSent: rsvps.length })
}
