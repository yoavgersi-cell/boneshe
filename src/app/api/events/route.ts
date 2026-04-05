import { createClient } from '@/lib/supabase/server'
import { generateSlug } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { type, title, date, time, location, message, max_guests, rsvp_deadline, has_items, is_item_required, show_guest_list, items } = body

  if (!type || !title) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  if (!['now', 'planned'].includes(type)) {
    return NextResponse.json({ error: 'Invalid event type' }, { status: 400 })
  }

  // Generate unique slug
  let slug = generateSlug()
  let attempts = 0
  while (attempts < 5) {
    const { data: existing } = await supabase.from('events').select('id').eq('slug', slug).single()
    if (!existing) break
    slug = generateSlug()
    attempts++
  }

  const { data: event, error } = await supabase
    .from('events')
    .insert({
      creator_id: user.id,
      slug,
      type,
      title,
      date: date || null,
      time: time || null,
      location: location?.trim() || null,
      message: message?.trim() || null,
      max_guests: max_guests || null,
      rsvp_deadline: rsvp_deadline || null,
      has_items: has_items ?? false,
      is_item_required: is_item_required ?? false,
      show_guest_list: show_guest_list ?? true,
      status: 'open',
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // Insert items if provided
  if (items && items.length > 0) {
    const itemsToInsert = items.map((item: {
      name: string; type: string; total_quantity?: number
      max_people?: number; assigned_to_email?: string; assigned_to_name?: string
    }, idx: number) => ({
      event_id: event.id,
      name: item.name,
      type: item.type,
      total_quantity: item.total_quantity || null,
      max_people: item.max_people || 1,
      assigned_to_email: item.assigned_to_email || null,
      assigned_to_name: item.assigned_to_name || null,
      free_text_allowed: false,
      position: idx,
    }))

    const { error: itemsError } = await supabase.from('items').insert(itemsToInsert)
    if (itemsError) {
      return NextResponse.json({ error: itemsError.message }, { status: 500 })
    }
  }

  return NextResponse.json({ event }, { status: 201 })
}
