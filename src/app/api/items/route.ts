import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { event_id, name, type, total_quantity, max_people, assigned_to_email, assigned_to_name, free_text_allowed, position } = body

  // Verify creator owns event
  const { data: event } = await supabase
    .from('events')
    .select('id, creator_id')
    .eq('id', event_id)
    .single()

  if (!event || event.creator_id !== user.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { data: item, error } = await supabase
    .from('items')
    .insert({
      event_id,
      name,
      type,
      total_quantity: total_quantity || null,
      max_people: max_people || 1,
      assigned_to_email: assigned_to_email || null,
      assigned_to_name: assigned_to_name || null,
      free_text_allowed: free_text_allowed ?? false,
      position: position ?? 0,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ item }, { status: 201 })
}
