'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Event, Item, Rsvp, ItemClaim } from '@/lib/types'

type RsvpWithClaims = Rsvp & {
  item_claims: (ItemClaim & { items: { name: string; type: string } })[]
}

type ItemWithClaims = Item & {
  item_claims: (ItemClaim & { rsvps: { name: string; email: string } })[]
}

type NewItemDraft = {
  name: string
  type: 'unit' | 'quantity' | 'category'
  total_quantity: string
  max_people: string
}

export default function ManageClient({
  event,
  initialRsvps,
  initialItems,
  eventUrl,
}: {
  event: Event
  initialRsvps: RsvpWithClaims[]
  initialItems: ItemWithClaims[]
  eventUrl: string
}) {
  const router = useRouter()
  const [rsvps, setRsvps] = useState(initialRsvps)
  const [items, setItems] = useState(initialItems)
  const [closing, setClosing] = useState(false)
  const [sendingReminder, setSendingReminder] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [addingItem, setAddingItem] = useState(false)
  const [newItem, setNewItem] = useState<NewItemDraft>({
    name: '', type: 'unit', total_quantity: '', max_people: '1'
  })

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(null), 3000)
  }

  const refreshData = useCallback(async () => {
    const supabase = createClient()
    const [{ data: rsvpsData }, { data: itemsData }] = await Promise.all([
      supabase
        .from('rsvps')
        .select('*, item_claims(*, items(name, type))')
        .eq('event_id', event.id)
        .order('created_at'),
      supabase
        .from('items')
        .select('*, item_claims(*, rsvps(name, email))')
        .eq('event_id', event.id)
        .order('position'),
    ])
    if (rsvpsData) setRsvps(rsvpsData)
    if (itemsData) setItems(itemsData)
  }, [event.id])

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`manage-${event.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvps', filter: `event_id=eq.${event.id}` }, refreshData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'item_claims' }, refreshData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: `event_id=eq.${event.id}` }, refreshData)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [event.id, refreshData])

  const activeRsvps = rsvps.filter(r => !r.cancelled_at)
  const totalPeople = activeRsvps.reduce((sum, r) => sum + r.guest_count, 0)
  const coveredItems = items.filter(i => {
    const claimed = i.item_claims.reduce((s, c) => s + c.quantity_claimed, 0)
    if (i.type === 'unit') return i.item_claims.length >= 1
    if (i.type === 'quantity') return claimed >= (i.total_quantity ?? 0)
    if (i.type === 'category') return i.item_claims.length >= i.max_people
    return false
  }).length

  async function handleClose() {
    setClosing(true)
    try {
      const res = await fetch(`/api/manage/${event.slug}/close`, { method: 'POST' })
      if (res.ok) {
        showToast('האירוע נסגר ואימיילים נשלחו לכל המגיעים')
        router.refresh()
      }
    } finally {
      setClosing(false)
    }
  }

  async function handleReminder() {
    setSendingReminder(true)
    try {
      const res = await fetch(`/api/manage/${event.slug}/reminder`, { method: 'POST' })
      const data = await res.json()
      if (res.ok) showToast(`תזכורת נשלחה ל-${data.emailsSent} אנשים`)
    } finally {
      setSendingReminder(false)
    }
  }

  async function handleDeleteEvent() {
    const res = await fetch(`/api/events/${event.slug}`, { method: 'DELETE' })
    if (res.ok) router.push('/dashboard')
  }

  async function handleRemoveRsvp(rsvpId: string) {
    const res = await fetch(`/api/manage/${event.slug}/rsvps/${rsvpId}`, { method: 'DELETE' })
    if (res.ok) {
      showToast('האורח הוסר')
      await refreshData()
    }
  }

  async function handleRemoveClaim(claimId: string) {
    const res = await fetch(`/api/claims/${claimId}`, { method: 'DELETE' })
    if (res.ok) {
      showToast('הפריט שוחרר')
      await refreshData()
    }
  }

  async function handleAddItem() {
    if (!newItem.name.trim()) return
    const res = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_id: event.id,
        name: newItem.name.trim(),
        type: newItem.type,
        total_quantity: newItem.type === 'quantity' ? parseInt(newItem.total_quantity) || 1 : null,
        max_people: newItem.type === 'category' ? parseInt(newItem.max_people) || 1 : 1,
        position: items.length,
      }),
    })
    if (res.ok) {
      setNewItem({ name: '', type: 'unit', total_quantity: '', max_people: '1' })
      setAddingItem(false)
      showToast('פריט נוסף')
      await refreshData()
    }
  }

  async function handleDeleteItem(itemId: string) {
    const res = await fetch(`/api/items/${itemId}`, { method: 'DELETE' })
    if (res.ok) {
      showToast('פריט נמחק')
      await refreshData()
    }
  }

  function getItemCoverage(item: ItemWithClaims): 'covered' | 'partial' | 'empty' {
    if (item.item_claims.length === 0) return 'empty'
    const claimed = item.item_claims.reduce((s, c) => s + c.quantity_claimed, 0)
    if (item.type === 'unit') return item.item_claims.length >= 1 ? 'covered' : 'empty'
    if (item.type === 'quantity') {
      if (claimed >= (item.total_quantity ?? 0)) return 'covered'
      return 'partial'
    }
    if (item.type === 'category') {
      if (item.item_claims.length >= item.max_people) return 'covered'
      return 'partial'
    }
    return 'empty'
  }

  const coverageBg = { covered: 'bg-green-50 border-green-200', partial: 'bg-yellow-50 border-yellow-200', empty: 'bg-red-50 border-red-200' }
  const coverageDot = { covered: 'bg-green-500', partial: 'bg-yellow-500', empty: 'bg-red-500' }

  return (
    <div>
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 z-50 max-w-sm mx-auto bg-gray-900 text-white px-4 py-3 rounded-xl shadow-lg text-center text-sm font-medium animate-fade-in">
          {toast}
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-3xl font-bold text-indigo-600">{totalPeople}</div>
          <div className="text-sm text-gray-500 mt-1">אנשים מגיעים</div>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="text-3xl font-bold text-indigo-600">{activeRsvps.length}</div>
          <div className="text-sm text-gray-500 mt-1">רישומים</div>
        </div>
        {event.has_items && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 col-span-2">
            <div className="text-3xl font-bold text-indigo-600">{coveredItems}/{items.length}</div>
            <div className="text-sm text-gray-500 mt-1">פריטים מכוסים</div>
            <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: items.length > 0 ? `${(coveredItems / items.length) * 100}%` : '0%' }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => navigator.clipboard.writeText(eventUrl).then(() => showToast('קישור הועתק'))}
            className="flex-1 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-3 rounded-xl text-sm transition-colors"
          >
            📋 העתק קישור
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`הוזמנת ל${event.title} לאישור הגעה: ${eventUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center bg-green-50 border border-green-200 hover:bg-green-100 text-green-700 font-medium py-2.5 px-3 rounded-xl text-sm transition-colors"
          >
            📲 שתף WhatsApp
          </a>
        </div>

        {event.status === 'open' && (
          <button
            onClick={handleReminder}
            disabled={sendingReminder || activeRsvps.length === 0}
            className="w-full bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-700 font-medium py-2.5 px-3 rounded-xl text-sm transition-colors disabled:opacity-50"
          >
            {sendingReminder ? 'שולח תזכורות...' : '📬 שלח תזכורת לכולם'}
          </button>
        )}

        {event.status === 'open' && (
          <button
            onClick={handleClose}
            disabled={closing}
            className="w-full bg-red-50 border border-red-200 hover:bg-red-100 text-red-700 font-bold py-2.5 px-3 rounded-xl text-sm transition-colors disabled:opacity-50"
          >
            {closing ? 'סוגר...' : '🔒 סגור הרשמה ושלח אישורים'}
          </button>
        )}
      </div>

      {/* Guest list */}
      <div className="mb-6">
        <h3 className="font-bold text-gray-900 mb-3">רשימת מגיעים ({activeRsvps.length})</h3>
        {activeRsvps.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center text-gray-400">
            <div className="text-3xl mb-2">👤</div>
            <p>עדיין אין מגיעים</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {activeRsvps.map(rsvp => (
              <div key={rsvp.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-gray-900">{rsvp.name}</div>
                    <div className="text-sm text-gray-500">{rsvp.email}</div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                      <span>👥 {rsvp.guest_count} {rsvp.guest_count === 1 ? 'אדם' : 'אנשים'}</span>
                      {rsvp.item_claims.length > 0 && (
                        <span className="text-indigo-600">
                          📦 {rsvp.item_claims.map(c => c.items?.name).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveRsvp(rsvp.id)}
                    className="text-gray-300 hover:text-red-400 transition-colors text-sm"
                  >
                    הסר
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Items panel (bring type only) */}
      {event.has_items && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-gray-900">פריטים ({items.length})</h3>
            {event.status === 'open' && (
              <button
                onClick={() => setAddingItem(true)}
                className="text-sm text-indigo-600 hover:underline font-medium"
              >
                + הוסף פריט
              </button>
            )}
          </div>

          {addingItem && (
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 mb-3">
              <h4 className="font-medium text-gray-800 mb-3 text-sm">פריט חדש</h4>
              <div className="flex flex-col gap-2">
                <input
                  type="text"
                  value={newItem.name}
                  onChange={e => setNewItem(p => ({ ...p, name: e.target.value }))}
                  placeholder="שם הפריט"
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <select
                  value={newItem.type}
                  onChange={e => setNewItem(p => ({ ...p, type: e.target.value as 'unit' | 'quantity' | 'category' }))}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                >
                  <option value="unit">יחידה</option>
                  <option value="quantity">כמות</option>
                  <option value="category">קטגוריה</option>
                </select>
                {newItem.type === 'quantity' && (
                  <input
                    type="number"
                    value={newItem.total_quantity}
                    onChange={e => setNewItem(p => ({ ...p, total_quantity: e.target.value }))}
                    placeholder="כמות כוללת"
                    min={1}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                )}
                {newItem.type === 'category' && (
                  <input
                    type="number"
                    value={newItem.max_people}
                    onChange={e => setNewItem(p => ({ ...p, max_people: e.target.value }))}
                    placeholder="מקסימום אנשים"
                    min={1}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                )}
                <div className="flex gap-2">
                  <button
                    onClick={handleAddItem}
                    className="flex-1 bg-indigo-600 text-white font-medium py-2 rounded-lg text-sm hover:bg-indigo-700 transition-colors"
                  >
                    הוסף
                  </button>
                  <button
                    onClick={() => setAddingItem(false)}
                    className="flex-1 border border-gray-200 text-gray-600 font-medium py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                  >
                    ביטול
                  </button>
                </div>
              </div>
            </div>
          )}

          {items.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-gray-400">
              <div className="text-3xl mb-2">📦</div>
              <p>אין פריטים עדיין</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {items.map(item => {
                const coverage = getItemCoverage(item)
                const claimed = item.item_claims.reduce((s, c) => s + c.quantity_claimed, 0)
                const total = item.type === 'quantity' ? item.total_quantity : item.max_people

                return (
                  <div
                    key={item.id}
                    className={`border rounded-2xl p-4 ${coverageBg[coverage]}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${coverageDot[coverage]}`} />
                        <span className="font-bold text-gray-900 truncate">{item.name}</span>
                        <span className="text-xs text-gray-500 flex-shrink-0">
                          {item.type === 'unit' && 'יחידה'}
                          {item.type === 'quantity' && `${claimed}/${total}`}
                          {item.type === 'category' && `${item.item_claims.length}/${total}`}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="text-gray-300 hover:text-red-400 transition-colors text-sm flex-shrink-0"
                      >
                        מחק
                      </button>
                    </div>

                    {item.item_claims.length > 0 && (
                      <div className="flex flex-col gap-1 mt-2">
                        {item.item_claims.map(claim => (
                          <div key={claim.id} className="flex items-center justify-between bg-white/60 rounded-lg px-2 py-1 text-sm">
                            <span className="text-gray-700">
                              {claim.rsvps?.name}
                              {claim.free_text && <span className="text-gray-500"> — {claim.free_text}</span>}
                              {item.type === 'quantity' && claim.quantity_claimed > 1 && (
                                <span className="text-gray-500"> ×{claim.quantity_claimed}</span>
                              )}
                            </span>
                            <button
                              onClick={() => handleRemoveClaim(claim.id)}
                              className="text-gray-300 hover:text-red-400 text-xs transition-colors"
                            >
                              שחרר
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Danger zone */}
      <div className="border border-red-200 rounded-2xl p-4">
        <h3 className="font-bold text-red-700 mb-3 text-sm">אזור מסוכן</h3>
        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full border border-red-300 text-red-600 font-medium py-2.5 rounded-xl text-sm hover:bg-red-50 transition-colors"
          >
            🗑 מחק אירוע לצמיתות
          </button>
        ) : (
          <div>
            <p className="text-red-600 text-sm mb-3">האם אתה בטוח? פעולה זו לא ניתנת לביטול.</p>
            <div className="flex gap-2">
              <button
                onClick={handleDeleteEvent}
                className="flex-1 bg-red-600 text-white font-bold py-2.5 rounded-xl text-sm hover:bg-red-700 transition-colors"
              >
                כן, מחק
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 border border-gray-200 text-gray-600 font-medium py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-colors"
              >
                ביטול
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
