'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd'
import { buildWhatsAppUrl } from '@/lib/utils'
import type { EventType, ItemType } from '@/lib/types'

// ─── SVG Icon components ──────────────────────────────────────────────────────

function IconFlash({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L4.5 13.5H12L11 22L19.5 10.5H12L13 2z" />
    </svg>
  )
}

function IconCalendar({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  )
}

function IconPackage({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16v-2" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12" />
    </svg>
  )
}

function IconGrip({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="9" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="18" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconClose({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  )
}

function IconWhatsApp({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────

type ItemDraft = {
  id: string
  name: string
  type: ItemType
  total_quantity: number | null
  max_people: number
  assigned_to_email: string
  assigned_to_name: string
}

let itemCounter = 0
function newItem(): ItemDraft {
  return {
    id: `item-${++itemCounter}`,
    name: '',
    type: 'unit',
    total_quantity: null,
    max_people: 1,
    assigned_to_email: '',
    assigned_to_name: '',
  }
}

// ─── Field components ─────────────────────────────────────────────────────────

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}{required && <span className="text-gray-400 mr-0.5"> *</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls = "w-full border border-gray-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition bg-white placeholder-gray-300"
const smallInputCls = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition bg-white placeholder-gray-300"

// ─── Main component ───────────────────────────────────────────────────────────

export default function CreatePage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [eventType, setEventType] = useState<EventType | null>(null)
  const [loading, setLoading] = useState(false)
  const [createdSlug, setCreatedSlug] = useState<string | null>(null)
  const [error, setError] = useState('')

  // Event fields
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [location, setLocation] = useState('')
  const [message, setMessage] = useState('')
  const [maxGuests, setMaxGuests] = useState('')
  const [rsvpDeadline, setRsvpDeadline] = useState('')
  const [showGuestList, setShowGuestList] = useState(true)

  // Items
  const [hasItems, setHasItems] = useState(false)
  const [isItemRequired, setIsItemRequired] = useState(false)
  const [items, setItems] = useState<ItemDraft[]>([newItem()])

  function addItem() { setItems(prev => [...prev, newItem()]) }

  function updateItem(id: string, field: keyof ItemDraft, value: string | number | null | ItemType) {
    setItems(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item))
  }

  function removeItem(id: string) {
    setItems(prev => prev.filter(item => item.id !== id))
  }

  function onDragEnd(result: DropResult) {
    if (!result.destination) return
    const reordered = Array.from(items)
    const [moved] = reordered.splice(result.source.index, 1)
    reordered.splice(result.destination.index, 0, moved)
    setItems(reordered)
  }

  function validate(): string | null {
    if (!title.trim()) return 'שם האירוע הוא שדה חובה'
    if (eventType === 'planned') {
      if (!date) return 'תאריך הוא שדה חובה'
      if (!time) return 'שעה היא שדה חובה'
      if (!location.trim()) return 'מיקום הוא שדה חובה'
    }
    return null
  }

  async function handleSubmit() {
    const err = validate()
    if (err) { setError(err); return }
    setError('')
    setLoading(true)

    try {
      const validItems = items.filter(i => i.name.trim())

      const body = {
        type: eventType,
        title: title.trim(),
        date: date || null,
        time: time || null,
        location: location.trim() || null,
        message: message.trim() || null,
        max_guests: maxGuests ? parseInt(maxGuests) : null,
        rsvp_deadline: rsvpDeadline || null,
        has_items: hasItems,
        is_item_required: isItemRequired,
        show_guest_list: showGuestList,
        items: hasItems ? validItems.map(item => ({
          name: item.name.trim(),
          type: item.type,
          total_quantity: item.type === 'quantity' ? (item.total_quantity || 1) : null,
          max_people: item.type === 'category' ? item.max_people : 1,
          assigned_to_email: item.assigned_to_email || null,
          assigned_to_name: item.assigned_to_name || null,
        })) : [],
      }

      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()
      if (!res.ok) { setError(data.error || 'שגיאה ביצירת האירוע'); return }

      setCreatedSlug(data.event.slug)
      setStep(3)
    } catch {
      setError('שגיאת רשת. נסה שוב.')
    } finally {
      setLoading(false)
    }
  }

  const appUrl = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL || '')
  const eventUrl = createdSlug ? `${appUrl}/e/${createdSlug}` : ''

  // ─── Step 1: type selection ─────────────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="min-h-screen bg-white">
        <header className="px-4 py-5 border-b border-gray-100">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <button onClick={() => router.push('/dashboard')} className="text-sm text-gray-400 hover:text-gray-700 transition">
              ← חזור
            </button>
            <span className="text-sm font-medium text-gray-400">יצירת מפגש</span>
            <div className="w-12" />
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-10">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">מה סוג המפגש?</h1>
          <p className="text-gray-400 text-sm mb-8">בחר את הסוג המתאים</p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => { setEventType('now'); setStep(2) }}
              className="w-full text-right bg-white hover:bg-gray-50 border border-gray-200 hover:border-gray-400 rounded-2xl p-5 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gray-100 group-hover:bg-gray-900 flex items-center justify-center transition-colors flex-shrink-0">
                  <IconFlash className="w-5 h-5 text-gray-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <div className="font-semibold text-gray-900 text-base">עכשיו</div>
                  <div className="text-sm text-gray-400 mt-0.5">מפגש ספונטני — רק שם ואולי מיקום</div>
                </div>
              </div>
            </button>

            <button
              onClick={() => { setEventType('planned'); setStep(2) }}
              className="w-full text-right bg-white hover:bg-gray-50 border border-gray-200 hover:border-gray-400 rounded-2xl p-5 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gray-100 group-hover:bg-gray-900 flex items-center justify-center transition-colors flex-shrink-0">
                  <IconCalendar className="w-5 h-5 text-gray-600 group-hover:text-white transition-colors" />
                </div>
                <div>
                  <div className="font-semibold text-gray-900 text-base">נקבע</div>
                  <div className="text-sm text-gray-400 mt-0.5">תאריך, שעה ומיקום קבועים — ספירת מגיעים</div>
                </div>
              </div>
            </button>
          </div>
        </main>
      </div>
    )
  }

  // ─── Step 2: details form ───────────────────────────────────────────────────
  if (step === 2) {
    return (
      <div className="min-h-screen bg-white">
        <header className="px-4 py-5 border-b border-gray-100 sticky top-0 z-10 bg-white">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <button onClick={() => setStep(1)} className="text-sm text-gray-400 hover:text-gray-700 transition">
              ← חזור
            </button>
            <span className="text-sm font-medium text-gray-500">
              {eventType === 'now' ? 'עכשיו' : 'נקבע'}
            </span>
            <div className="w-12" />
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 pb-32">
          <div className="flex flex-col gap-5">

            <Field label="שם האירוע" required>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={eventType === 'now' ? 'למשל: מי פנוי עכשיו?' : 'למשל: שבת אצלנו'}
                className={inputCls}
                autoFocus
              />
            </Field>

            {eventType === 'planned' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="תאריך" required>
                    <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inputCls} />
                  </Field>
                  <Field label="שעה" required>
                    <input type="time" value={time} onChange={e => setTime(e.target.value)} className={inputCls} />
                  </Field>
                </div>

                <Field label="מיקום" required>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="כתובת או שם מקום"
                    className={inputCls}
                  />
                </Field>
              </>
            )}

            {eventType === 'now' && (
              <Field label="מיקום">
                <input
                  type="text"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="אופציונלי"
                  className={inputCls}
                />
              </Field>
            )}

            <Field label="הודעה לאורחים">
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="מה שרצית להוסיף..."
                rows={2}
                className={`${inputCls} resize-none`}
              />
            </Field>

            {eventType === 'planned' && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="מקסימום אורחים">
                  <input
                    type="number"
                    value={maxGuests}
                    onChange={e => setMaxGuests(e.target.value)}
                    min={1}
                    placeholder="ללא הגבלה"
                    className={inputCls}
                  />
                </Field>
                <Field label="דדליין הרשמה">
                  <input
                    type="datetime-local"
                    value={rsvpDeadline}
                    onChange={e => setRsvpDeadline(e.target.value)}
                    className={`${inputCls} text-sm`}
                  />
                </Field>
              </div>
            )}

            {/* Show guest list toggle */}
            <label className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-sm text-gray-600">הצג רשימת מגיעים לאורחים</span>
              <Toggle checked={showGuestList} onChange={setShowGuestList} />
            </label>

            {/* Divider */}
            <div className="border-t border-gray-100" />

            {/* Items toggle */}
            <div>
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${hasItems ? 'bg-gray-900' : 'bg-gray-100'}`}>
                    <IconPackage className={`w-4 h-4 transition-colors ${hasItems ? 'text-white' : 'text-gray-400'}`} />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900">האורחים מביאים משהו?</div>
                    <div className="text-xs text-gray-400">פוטלאק, שבת, טיול קבוצתי...</div>
                  </div>
                </div>
                <Toggle checked={hasItems} onChange={v => { setHasItems(v); if (!v) setIsItemRequired(false) }} />
              </label>

              {hasItems && (
                <div className="mt-4 pr-12">
                  {/* Item required toggle */}
                  <label className="flex items-center justify-between mb-4 cursor-pointer">
                    <span className="text-sm text-gray-600">חובה לבחור פריט לאישור הגעה</span>
                    <Toggle checked={isItemRequired} onChange={setIsItemRequired} />
                  </label>

                  {/* Items builder */}
                  <DragDropContext onDragEnd={onDragEnd}>
                    <Droppable droppableId="items">
                      {(provided) => (
                        <div ref={provided.innerRef} {...provided.droppableProps} className="flex flex-col gap-2 mb-2">
                          {items.map((item, index) => (
                            <Draggable key={item.id} draggableId={item.id} index={index}>
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  className={`bg-gray-50 rounded-xl p-3 border transition-shadow ${
                                    snapshot.isDragging ? 'shadow-md border-gray-300' : 'border-gray-200'
                                  }`}
                                >
                                  <div className="flex items-start gap-2">
                                    <div
                                      {...provided.dragHandleProps}
                                      className="mt-2.5 text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing flex-shrink-0"
                                    >
                                      <IconGrip className="w-4 h-4" />
                                    </div>

                                    <div className="flex-1 flex flex-col gap-2">
                                      <div className="flex gap-2">
                                        <input
                                          type="text"
                                          value={item.name}
                                          onChange={e => updateItem(item.id, 'name', e.target.value)}
                                          placeholder="שם הפריט"
                                          className={smallInputCls}
                                        />
                                        <select
                                          value={item.type}
                                          onChange={e => updateItem(item.id, 'type', e.target.value as ItemType)}
                                          className="border border-gray-200 rounded-lg px-2 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent min-w-[90px]"
                                        >
                                          <option value="unit">יחידה</option>
                                          <option value="quantity">כמות</option>
                                          <option value="category">קטגוריה</option>
                                        </select>
                                      </div>

                                      {item.type === 'quantity' && (
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs text-gray-500">סה״כ:</span>
                                          <input
                                            type="number"
                                            min={1}
                                            value={item.total_quantity ?? ''}
                                            onChange={e => updateItem(item.id, 'total_quantity', parseInt(e.target.value) || null)}
                                            placeholder="כמה יחידות?"
                                            className="w-28 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-gray-900"
                                          />
                                        </div>
                                      )}

                                      {item.type === 'category' && (
                                        <div className="flex items-center gap-2">
                                          <span className="text-xs text-gray-500">כמה אנשים:</span>
                                          <input
                                            type="number"
                                            min={1}
                                            value={item.max_people}
                                            onChange={e => updateItem(item.id, 'max_people', parseInt(e.target.value) || 1)}
                                            className="w-16 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-gray-900"
                                          />
                                        </div>
                                      )}

                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="text"
                                          value={item.assigned_to_name}
                                          onChange={e => updateItem(item.id, 'assigned_to_name', e.target.value)}
                                          placeholder="שם (הקצאה מראש)"
                                          className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-gray-900 placeholder-gray-300"
                                        />
                                        <input
                                          type="email"
                                          value={item.assigned_to_email}
                                          onChange={e => updateItem(item.id, 'assigned_to_email', e.target.value)}
                                          placeholder="אימייל (הקצאה)"
                                          className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs bg-white focus:outline-none focus:ring-1 focus:ring-gray-900 placeholder-gray-300"
                                        />
                                      </div>
                                    </div>

                                    <button
                                      onClick={() => removeItem(item.id)}
                                      className="mt-2 text-gray-300 hover:text-gray-600 transition-colors flex-shrink-0"
                                    >
                                      <IconClose className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          ))}
                          {provided.placeholder}
                        </div>
                      )}
                    </Droppable>
                  </DragDropContext>

                  <button
                    onClick={addItem}
                    className="w-full border border-dashed border-gray-300 hover:border-gray-500 text-gray-400 hover:text-gray-700 text-sm font-medium py-2.5 rounded-xl transition-colors"
                  >
                    + הוסף פריט
                  </button>
                </div>
              )}
            </div>

          </div>

          {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
        </main>

        {/* Sticky submit */}
        <div className="fixed bottom-0 right-0 left-0 bg-white border-t border-gray-100 p-4 z-20">
          <div className="max-w-lg mx-auto">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-gray-900 hover:bg-gray-700 disabled:opacity-40 text-white font-semibold py-4 rounded-2xl text-base transition-colors"
            >
              {loading ? 'יוצר...' : 'צור אירוע'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── Step 3: success ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-2">האירוע נוצר</h2>
        <p className="text-gray-400 text-sm mb-8">שתף את הקישור ב-WhatsApp</p>

        {/* URL bar */}
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-left">
          <span className="text-gray-500 text-sm truncate flex-1">{eventUrl}</span>
          <button
            onClick={() => navigator.clipboard.writeText(eventUrl)}
            className="text-gray-400 hover:text-gray-900 transition-colors flex-shrink-0"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
            </svg>
          </button>
        </div>

        <a
          href={buildWhatsAppUrl(title, eventUrl)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2.5 w-full bg-[#25D366] hover:bg-[#20bd5a] text-white font-semibold py-4 rounded-2xl transition-colors text-base mb-3"
        >
          <IconWhatsApp className="w-5 h-5" />
          שתף ב-WhatsApp
        </a>

        <div className="flex gap-3">
          <button
            onClick={() => router.push(`/e/${createdSlug}/manage`)}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 rounded-xl transition-colors text-sm"
          >
            לניהול
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="flex-1 border border-gray-200 text-gray-500 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors text-sm"
          >
            לדשבורד
          </button>
        </div>
      </main>
    </div>
  )
}

// ─── Toggle component ─────────────────────────────────────────────────────────

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ${
        checked ? 'bg-gray-900' : 'bg-gray-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  )
}
