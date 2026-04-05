import { createClient, createServiceClient } from '@/lib/supabase/server'
import { generateIcs } from '@/lib/ics-utils'
import { ConfirmationEmail } from '@/emails/confirmation'
import { Resend } from 'resend'
import { render } from '@react-email/components'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'

const resend = new Resend(process.env.RESEND_API_KEY)

// Simple in-memory rate limiting (per IP, resets on cold start)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 })
    return true
  }
  if (entry.count >= 10) return false
  entry.count++
  return true
}

export async function POST(request: Request) {
  const headerStore = await headers()
  const ip = headerStore.get('x-forwarded-for')?.split(',')[0] ?? 'unknown'

  if (!checkRateLimit(ip)) {
    return NextResponse.json({ error: 'יותר מדי ניסיונות. נסה שוב בעוד שעה.' }, { status: 429 })
  }

  const body = await request.json()
  const { event_id, name, email, guest_count, item_claims } = body

  if (!event_id || !name || !email) {
    return NextResponse.json({ error: 'שדות חסרים' }, { status: 400 })
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: 'כתובת אימייל לא תקינה' }, { status: 400 })
  }

  // Use service client for public inserts (bypasses RLS for rsvp insert)
  const supabase = await createServiceClient()

  // Load event
  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', event_id)
    .single()

  if (!event) {
    return NextResponse.json({ error: 'אירוע לא נמצא' }, { status: 404 })
  }

  if (event.status === 'closed') {
    return NextResponse.json({ error: 'האירוע נסגר לרישום' }, { status: 400 })
  }

  if (event.rsvp_deadline && new Date(event.rsvp_deadline) < new Date()) {
    return NextResponse.json({ error: 'פג תוקף ההרשמה' }, { status: 400 })
  }

  // Check duplicate
  const { data: existingRsvp } = await supabase
    .from('rsvps')
    .select('id, cancelled_at')
    .eq('event_id', event_id)
    .eq('email', email.toLowerCase())
    .maybeSingle()

  if (existingRsvp && !existingRsvp.cancelled_at) {
    return NextResponse.json({ error: 'כבר נרשמת לאירוע זה', code: 'already_registered' }, { status: 409 })
  }

  // Check max_guests capacity
  if (event.max_guests) {
    const { data: rsvps } = await supabase
      .from('rsvps')
      .select('guest_count')
      .eq('event_id', event_id)
      .is('cancelled_at', null)

    const total = (rsvps || []).reduce((sum, r) => sum + r.guest_count, 0)
    if (total + (guest_count || 1) > event.max_guests) {
      return NextResponse.json({ error: 'האירוע מלא' }, { status: 400 })
    }
  }

  // Insert RSVP
  const { data: rsvp, error: rsvpError } = await supabase
    .from('rsvps')
    .insert({
      event_id,
      name,
      email: email.toLowerCase(),
      guest_count: guest_count || 1,
    })
    .select()
    .single()

  if (rsvpError) {
    return NextResponse.json({ error: rsvpError.message }, { status: 500 })
  }

  // Insert item claims
  let itemsSummary: string | null = null
  if (item_claims && item_claims.length > 0) {
    const claimsToInsert = item_claims.map((claim: { item_id: string; quantity_claimed?: number; free_text?: string }) => ({
      rsvp_id: rsvp.id,
      item_id: claim.item_id,
      quantity_claimed: claim.quantity_claimed || 1,
      free_text: claim.free_text || null,
    }))

    await supabase.from('item_claims').insert(claimsToInsert)

    // Build items summary text
    const { data: claimedItems } = await supabase
      .from('items')
      .select('name')
      .in('id', item_claims.map((c: { item_id: string }) => c.item_id))

    if (claimedItems) {
      itemsSummary = claimedItems.map(i => i.name).join(', ')
    }
  }

  // Generate ICS
  const icsBuffer = generateIcs(event, name, guest_count || 1, itemsSummary ?? undefined)

  // Send confirmation email
  const cancelUrl = `${process.env.NEXT_PUBLIC_APP_URL}/cancel/${rsvp.cancel_token}`

  try {
    const emailHtml = await render(
      ConfirmationEmail({
        guestName: name,
        eventTitle: event.title,
        eventDate: event.date,
        eventTime: event.time,
        eventLocation: event.location,
        eventMessage: event.message,
        guestCount: guest_count || 1,
        itemsSummary,
        cancelUrl,
      })
    )

    const attachments = icsBuffer
      ? [{ filename: 'event.ics', content: icsBuffer.toString('base64'), contentType: 'text/calendar' }]
      : []

    await resend.emails.send({
      from: 'בוא.נשב <noreply@boneshev.app>',
      to: email,
      subject: `אישרת הגעה ל${event.title} ✓`,
      html: emailHtml,
      attachments,
    })
  } catch (e) {
    console.error('Email send error:', e)
    // Don't fail the RSVP if email fails
  }

  return NextResponse.json({ rsvp }, { status: 201 })
}
