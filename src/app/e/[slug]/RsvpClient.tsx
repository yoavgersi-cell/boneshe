'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { buildWhatsAppUrl } from '@/lib/utils'
import type { Event, Item, ItemClaim } from '@/lib/types'

type ItemWithClaims = Item & { item_claims: ItemClaim[] }

type SelectedItem = {
  item_id: string
  quantity_claimed: number
  free_text: string
}

type RsvpState = 'form' | 'submitting' | 'success' | 'already_registered'

export default function RsvpClient({
  event,
  items: initialItems,
  initialConfirmedCount,
}: {
  event: Event
  items: ItemWithClaims[]
  initialConfirmedCount: number
}) {
  const [items, setItems] = useState<ItemWithClaims[]>(initialItems)
  const [confirmedCount, setConfirmedCount] = useState(initialConfirmedCount)
  const [state, setRsvpState] = useState<RsvpState>('form')
  const [conflictItemId, setConflictItemId] = useState<string | null>(null)

  // Form fields
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [guestCount, setGuestCount] = useState(1)
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])
  const [error, setError] = useState('')

  // Realtime subscriptions
  const refreshItems = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('items')
      .select('*, item_claims(*)')
      .eq('event_id', event.id)
      .order('position')
    if (data) setItems(data)
  }, [event.id])

  useEffect(() => {
    const supabase = createClient()

    // Subscribe to rsvp changes for confirmed count
    const rsvpChannel = supabase
      .channel(`rsvps-${event.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rsvps',
        filter: `event_id=eq.${event.id}`,
      }, async () => {
        const { data } = await supabase
          .from('rsvps')
          .select('guest_count')
          .eq('event_id', event.id)
          .is('cancelled_at', null)
        if (data) {
          const total = data.reduce((sum, r) => sum + r.guest_count, 0)
          setConfirmedCount(total)
        }
      })
      .subscribe()

    // Subscribe to item_claims changes
    const claimsChannel = supabase
      .channel(`claims-${event.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'item_claims',
      }, () => {
        refreshItems()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(rsvpChannel)
      supabase.removeChannel(claimsChannel)
    }
  }, [event.id, refreshItems])

  // Helper: compute available quantity/slots for an item
  function getAvailable(item: ItemWithClaims): number {
    const claimed = item.item_claims.reduce((sum, c) => sum + c.quantity_claimed, 0)
    if (item.type === 'unit') return item.item_claims.length === 0 ? 1 : 0
    if (item.type === 'quantity') return Math.max(0, (item.total_quantity ?? 0) - claimed)
    if (item.type === 'category') return Math.max(0, item.max_people - item.item_claims.length)
    return 0
  }

  function isItemSelected(itemId: string) {
    return selectedItems.some(s => s.item_id === itemId)
  }

  function selectItem(item: ItemWithClaims) {
    if (item.type === 'unit') {
      setSelectedItems([{ item_id: item.id, quantity_claimed: 1, free_text: '' }])
    } else if (item.type === 'quantity') {
      setSelectedItems(prev => {
        const existing = prev.find(s => s.item_id === item.id)
        if (existing) return prev.filter(s => s.item_id !== item.id)
        return [...prev, { item_id: item.id, quantity_claimed: 1, free_text: '' }]
      })
    } else if (item.type === 'category') {
      setSelectedItems(prev => {
        const existing = prev.find(s => s.item_id === item.id)
        if (existing) return prev.filter(s => s.item_id !== item.id)
        return [...prev, { item_id: item.id, quantity_claimed: 1, free_text: '' }]
      })
    }
  }

  function updateQuantity(itemId: string, qty: number) {
    setSelectedItems(prev =>
      prev.map(s => s.item_id === itemId ? { ...s, quantity_claimed: qty } : s)
    )
  }

  function updateFreeText(itemId: string, text: string) {
    setSelectedItems(prev =>
      prev.map(s => s.item_id === itemId ? { ...s, free_text: text } : s)
    )
  }

  async function handleSubmit() {
    setError('')

    if (!name.trim()) { setError('נא להזין שם'); return }
    if (!email.trim()) { setError('נא להזין אימייל'); return }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) { setError('כתובת אימייל לא תקינה'); return }
    if (event.has_items && event.is_item_required && selectedItems.length === 0) {
      setError('חובה לבחור פריט להבאה'); return
    }

    setRsvpState('submitting')
    try {
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: event.id,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          guest_count: guestCount,
          item_claims: selectedItems,
        }),
      })

      const data = await res.json()

      if (res.status === 409 && data.code === 'already_registered') {
        setRsvpState('already_registered')
        return
      }

      if (!res.ok) {
        // Check for item conflict
        if (data.error?.includes('הפריט נתפס')) {
          setConflictItemId(null)
          await refreshItems()
          setSelectedItems([])
          setError('הפריט שבחרת נתפס זה עתה. בחר פריט אחר.')
          setRsvpState('form')
          return
        }
        setError(data.error || 'שגיאה ברישום')
        setRsvpState('form')
        return
      }

      setRsvpState('success')
    } catch {
      setError('שגיאת רשת. נסה שוב.')
      setRsvpState('form')
    }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || ''
  const eventUrl = `${appUrl}/e/${event.slug}`

  const preAssignedItems = items.filter(
    i => i.assigned_to_email && i.assigned_to_email.toLowerCase() === email.toLowerCase()
  )

  if (state === 'success') {
    return (
      <div className="mt-8">
        <div className="bg-white rounded-2xl shadow-sm p-6 text-center mb-4">
          <div className="text-5xl mb-3">🎉</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">אישרת הגעה!</h2>
          <p className="text-gray-500 mb-1">שלחנו אישור לאימייל שלך.</p>
          {selectedItems.length > 0 && (
            <p className="text-indigo-600 font-medium text-sm mt-2">
              אתה מביא: {selectedItems.map(s => items.find(i => i.id === s.item_id)?.name).filter(Boolean).join(', ')}
            </p>
          )}
        </div>
        <a
          href={buildWhatsAppUrl(event.title, eventUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-2xl transition-colors"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          שתף עם חברים
        </a>
      </div>
    )
  }

  if (state === 'already_registered') {
    return (
      <div className="mt-8 bg-white rounded-2xl shadow-sm p-6 text-center">
        <div className="text-4xl mb-3">ℹ️</div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">כבר נרשמת!</h2>
        <p className="text-gray-500 mb-4">האימייל הזה כבר רשום לאירוע.</p>
        <button
          onClick={() => setRsvpState('form')}
          className="text-indigo-600 hover:underline text-sm"
        >
          חזור
        </button>
      </div>
    )
  }

  const allItemsTaken = event.has_items && items.length > 0 && items.every(i => getAvailable(i) === 0)

  return (
    <div className="mt-6">
      {/* Realtime confirmed count */}
      {event.show_guest_list && confirmedCount > 0 && (
        <div className="text-center text-sm text-gray-500 mb-4">
          ✅ <span className="font-bold text-gray-700">{confirmedCount}</span> אנשים כבר אישרו הגעה
        </div>
      )}

      {/* Items section */}
      {event.has_items && items.length > 0 && (
        <div className="mb-6">
          <h3 className="font-bold text-gray-900 mb-3">
            מה להביא?
            {event.is_item_required && <span className="text-red-500 text-sm font-normal mr-1">*חובה</span>}
          </h3>

          {allItemsTaken ? (
            <div className="bg-gray-100 rounded-2xl p-4 text-center">
              <p className="text-gray-600 font-medium mb-2">כל הפריטים תפוסים</p>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`שלום! רצינו לאשר הגעה ל${event.title} אבל כל הפריטים תפוסים. אפשר להוסיף עוד?`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-600 text-sm font-medium hover:underline"
              >
                שלח הודעה למארגן ב-WhatsApp
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {/* Pre-assigned items first */}
              {preAssignedItems.map(item => {
                const sel = selectedItems.find(s => s.item_id === item.id)
                const available = getAvailable(item)
                return (
                  <div
                    key={item.id}
                    className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900">{item.name}</span>
                          <span className="text-xs bg-amber-200 text-amber-800 px-2 py-0.5 rounded-full font-medium">
                            הוקצה לך
                          </span>
                        </div>
                        <p className="text-xs text-amber-700 mt-0.5">הפריט הזה הוקצה לך מראש על ידי המארגן</p>
                      </div>
                      <button
                        onClick={() => selectItem(item)}
                        disabled={available === 0 && !sel}
                        className={`min-w-[80px] py-2 px-3 rounded-xl font-medium text-sm transition-colors ${
                          sel
                            ? 'bg-indigo-600 text-white'
                            : 'bg-amber-200 text-amber-900 hover:bg-amber-300'
                        }`}
                      >
                        {sel ? '✓ בחרת' : 'אני מביא'}
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* Regular items */}
              {items.filter(i => !preAssignedItems.includes(i)).map(item => {
                const available = getAvailable(item)
                const sel = selectedItems.find(s => s.item_id === item.id)
                const isTaken = available === 0

                return (
                  <div
                    key={item.id}
                    className={`bg-white border-2 rounded-2xl p-4 transition-colors ${
                      sel
                        ? 'border-indigo-400 bg-indigo-50'
                        : isTaken
                          ? 'border-gray-100 opacity-60'
                          : 'border-gray-200 hover:border-indigo-200'
                    } ${conflictItemId === item.id ? 'border-red-400 bg-red-50' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <div className="font-bold text-gray-900">{item.name}</div>
                        <div className="text-sm text-gray-500 mt-0.5">
                          {item.type === 'unit' && (isTaken ? 'תפוס' : 'פנוי')}
                          {item.type === 'quantity' && `נשאר ${available} מתוך ${item.total_quantity}`}
                          {item.type === 'category' && `נשארו ${available} מקומות`}
                        </div>
                      </div>
                      {!isTaken && (
                        <button
                          onClick={() => selectItem(item)}
                          className={`min-h-[44px] py-2 px-4 rounded-xl font-medium text-sm transition-colors ${
                            sel
                              ? 'bg-indigo-600 text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-indigo-100 hover:text-indigo-700'
                          }`}
                        >
                          {sel ? '✓ נבחר' : 'בחר'}
                        </button>
                      )}
                    </div>

                    {/* Quantity stepper */}
                    {sel && item.type === 'quantity' && (
                      <div className="flex items-center gap-3 mt-3 pt-3 border-t border-indigo-200">
                        <span className="text-sm text-gray-600">כמות:</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.id, Math.max(1, sel.quantity_claimed - 1))}
                            className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold hover:bg-indigo-200 flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="font-bold text-gray-900 w-6 text-center">{sel.quantity_claimed}</span>
                          <button
                            onClick={() => updateQuantity(item.id, Math.min(available + sel.quantity_claimed, sel.quantity_claimed + 1))}
                            className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold hover:bg-indigo-200 flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Free text for category */}
                    {sel && item.type === 'category' && (
                      <div className="mt-3 pt-3 border-t border-indigo-200">
                        <input
                          type="text"
                          value={sel.free_text}
                          onChange={e => updateFreeText(item.id, e.target.value)}
                          placeholder="מה בדיוק תביא?"
                          className="w-full border border-indigo-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* RSVP Form */}
      <div className="bg-white rounded-2xl shadow-sm p-5 flex flex-col gap-4">
        <h3 className="font-bold text-gray-900 text-lg">אישור הגעה</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">שם מלא <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="השם שלך"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">אימייל <span className="text-red-500">*</span></label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="כדי לקבל אישור ולינק לביטול"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">כמה אנשים?</label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setGuestCount(Math.max(1, guestCount - 1))}
              className="w-10 h-10 rounded-full bg-gray-100 text-gray-700 font-bold text-lg hover:bg-gray-200 flex items-center justify-center"
            >
              -
            </button>
            <span className="text-xl font-bold text-gray-900 w-8 text-center">{guestCount}</span>
            <button
              onClick={() => setGuestCount(Math.min(10, guestCount + 1))}
              className="w-10 h-10 rounded-full bg-gray-100 text-gray-700 font-bold text-lg hover:bg-gray-200 flex items-center justify-center"
            >
              +
            </button>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm font-medium">{error}</p>}
      </div>

      {/* Sticky submit button */}
      <div className="fixed bottom-0 right-0 left-0 bg-white border-t border-gray-200 p-4 z-20">
        <div className="max-w-lg mx-auto">
          <button
            onClick={handleSubmit}
            disabled={state === 'submitting'}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold py-4 rounded-2xl text-lg transition-colors"
          >
            {state === 'submitting' ? 'שולח...' : 'אני מגיע ←'}
          </button>
        </div>
      </div>
    </div>
  )
}
