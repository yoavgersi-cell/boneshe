import { createServiceClient } from '@/lib/supabase/server'
import { CancellationEmail } from '@/emails/cancellation'
import { Resend } from 'resend'
import { render } from '@react-email/components'
import { NextResponse } from 'next/server'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  const supabase = await createServiceClient()

  const { data: rsvp } = await supabase
    .from('rsvps')
    .select('*, events(*)')
    .eq('cancel_token', token)
    .maybeSingle()

  if (!rsvp) {
    return NextResponse.json({ error: 'לינק ביטול לא תקין' }, { status: 404 })
  }

  if (rsvp.cancelled_at) {
    return NextResponse.json({ error: 'ההשתתפות כבר בוטלה' }, { status: 400 })
  }

  // Check if there are item claims
  const { data: claims } = await supabase
    .from('item_claims')
    .select('id')
    .eq('rsvp_id', rsvp.id)

  const hadItems = (claims?.length ?? 0) > 0

  // Delete item claims (release items)
  await supabase.from('item_claims').delete().eq('rsvp_id', rsvp.id)

  // Mark as cancelled
  await supabase
    .from('rsvps')
    .update({ cancelled_at: new Date().toISOString() })
    .eq('id', rsvp.id)

  // Send cancellation email
  try {
    const emailHtml = await render(
      CancellationEmail({
        guestName: rsvp.name,
        eventTitle: rsvp.events.title,
        hadItems,
      })
    )

    await resend.emails.send({
      from: 'בוא.נשב <noreply@boneshev.app>',
      to: rsvp.email,
      subject: `ביטלת את השתתפותך ב${rsvp.events.title}`,
      html: emailHtml,
    })
  } catch (e) {
    console.error('Email send error:', e)
  }

  return NextResponse.json({ success: true, name: rsvp.name, eventTitle: rsvp.events.title })
}
