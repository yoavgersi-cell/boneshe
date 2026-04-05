import { createClient, createServiceClient } from '@/lib/supabase/server'
import { ReminderEmail } from '@/emails/reminder'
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

  const { data: rsvps } = await serviceSupabase
    .from('rsvps')
    .select('*, item_claims(*, items(name))')
    .eq('event_id', event.id)
    .is('cancelled_at', null)

  if (!rsvps || rsvps.length === 0) {
    return NextResponse.json({ success: true, emailsSent: 0 })
  }

  const emailPromises = rsvps.map(async (rsvp) => {
    const itemsSummary = rsvp.item_claims?.length
      ? rsvp.item_claims.map((c: { items: { name: string }; free_text?: string }) =>
          `${c.items?.name}${c.free_text ? ` (${c.free_text})` : ''}`
        ).join(', ')
      : null

    const cancelUrl = `${process.env.NEXT_PUBLIC_APP_URL}/cancel/${rsvp.cancel_token}`

    try {
      const emailHtml = await render(
        ReminderEmail({
          guestName: rsvp.name,
          eventTitle: event.title,
          eventDate: event.date,
          eventTime: event.time,
          eventLocation: event.location,
          itemsSummary,
          cancelUrl,
        })
      )

      await resend.emails.send({
        from: 'בוא.נשב <noreply@boneshev.app>',
        to: rsvp.email,
        subject: `תזכורת — ${event.title} ${event.date ? `ב${event.date}` : ''}`,
        html: emailHtml,
      })
    } catch (e) {
      console.error(`Failed to send reminder to ${rsvp.email}:`, e)
    }
  })

  await Promise.allSettled(emailPromises)

  return NextResponse.json({ success: true, emailsSent: rsvps.length })
}
