'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'

type State = 'loading' | 'ready' | 'confirming' | 'done' | 'error' | 'already_cancelled'

export default function CancelPage() {
  const params = useParams()
  const token = params.token as string

  const [state, setState] = useState<State>('loading')
  const [info, setInfo] = useState<{ name: string; eventTitle: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // We just show the confirmation UI without pre-fetching — simple approach
    setState('ready')
  }, [])

  async function handleCancel() {
    setState('confirming')
    try {
      const res = await fetch(`/api/cancel/${token}`, { method: 'POST' })
      const data = await res.json()

      if (!res.ok) {
        if (data.error?.includes('כבר בוטלה')) {
          setState('already_cancelled')
        } else {
          setError(data.error || 'שגיאה בביטול')
          setState('error')
        }
        return
      }

      setInfo({ name: data.name, eventTitle: data.eventTitle })
      setState('done')
    } catch {
      setError('שגיאת רשת. נסה שוב.')
      setState('error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg p-8 text-center">
        {state === 'loading' && (
          <div className="text-gray-500">טוען...</div>
        )}

        {state === 'ready' && (
          <>
            <div className="text-5xl mb-4">❓</div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">ביטול השתתפות</h1>
            <p className="text-gray-500 mb-6">
              האם אתה בטוח שברצונך לבטל את השתתפותך באירוע?
              <br />
              הפריטים שרשמת יוחזרו לרשימה.
            </p>
            <button
              onClick={handleCancel}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 px-6 rounded-xl transition-colors"
            >
              אני מבטל השתתפות
            </button>
            <a href="/" className="block mt-3 text-sm text-gray-400 hover:text-gray-600">
              חזור
            </a>
          </>
        )}

        {state === 'confirming' && (
          <>
            <div className="text-5xl mb-4 animate-pulse">⏳</div>
            <p className="text-gray-500">מבטל...</p>
          </>
        )}

        {state === 'done' && (
          <>
            <div className="text-5xl mb-4">✅</div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">ביטול אושר</h1>
            <p className="text-gray-600">
              {info?.name ? `${info.name}, ה` : 'ה'}השתתפותך {info?.eventTitle ? `ב${info.eventTitle}` : ''} בוטלה בהצלחה.
            </p>
            <p className="text-sm text-gray-400 mt-3">
              שלחנו אישור לאימייל שלך.
            </p>
          </>
        )}

        {state === 'already_cancelled' && (
          <>
            <div className="text-5xl mb-4">ℹ️</div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">כבר בוטלת</h1>
            <p className="text-gray-500">ההשתתפות שלך כבר בוטלה בעבר.</p>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="text-5xl mb-4">❌</div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">שגיאה</h1>
            <p className="text-gray-500 mb-4">{error}</p>
            <button
              onClick={() => setState('ready')}
              className="text-sm text-indigo-600 hover:underline"
            >
              נסה שוב
            </button>
          </>
        )}
      </div>
    </div>
  )
}
