import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify the creator owns the event that this claim belongs to
  const { data: claim } = await supabase
    .from('item_claims')
    .select('id, items(event_id, events(creator_id))')
    .eq('id', id)
    .single()

  if (!claim) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const item = claim.items as unknown as { event_id: string; events: { creator_id: string } } | null
  if (!item || item.events.creator_id !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await supabase.from('item_claims').delete().eq('id', id)
  return NextResponse.json({ success: true })
}
