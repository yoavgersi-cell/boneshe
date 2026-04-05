export type EventType = 'now' | 'planned'
export type EventStatus = 'open' | 'closed'
export type ItemType = 'unit' | 'quantity' | 'category'

export interface Event {
  id: string
  creator_id: string
  slug: string
  type: EventType
  title: string
  date: string | null
  time: string | null
  location: string | null
  message: string | null
  max_guests: number | null
  rsvp_deadline: string | null
  has_items: boolean
  is_item_required: boolean
  show_guest_list: boolean
  status: EventStatus
  created_at: string
}

export interface Item {
  id: string
  event_id: string
  name: string
  type: ItemType
  total_quantity: number | null
  max_people: number
  assigned_to_email: string | null
  assigned_to_name: string | null
  free_text_allowed: boolean
  position: number
}

export interface Rsvp {
  id: string
  event_id: string
  name: string
  email: string
  guest_count: number
  cancel_token: string
  cancelled_at: string | null
  created_at: string
}

export interface ItemClaim {
  id: string
  rsvp_id: string
  item_id: string
  quantity_claimed: number
  free_text: string | null
  claimed_at: string
}

export interface ItemWithClaims extends Item {
  item_claims: ItemClaim[]
  claimed_quantity: number
  claimed_people: number
}

export interface RsvpWithClaims extends Rsvp {
  item_claims: (ItemClaim & { items: Item })[]
}
