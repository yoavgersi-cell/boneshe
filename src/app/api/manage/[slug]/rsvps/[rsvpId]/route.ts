import { createClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string; rsvpId: string }> }
) {
  const { slug, rsvpId } = await params
  const supabase = await createClient()
  const serviceSupabase = await createServiceClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: event } = await supabase
    .from('events')
    .select('id, creator_id')
    .eq('slug', slug)
    .single()

  if (!event || event.creator_id !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // Delete claims first, then rsvp
  await serviceSupabase.from('item_claims').delete().eq('rsvp_id', rsvpId)
  await serviceSupabase.from('rsvps').delete().eq('id', rsvpId).eq('event_id', event.id)

  return NextResponse.json({ success: true })
}
