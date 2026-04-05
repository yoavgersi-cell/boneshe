'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function DashboardActions({ userEmail }: { userEmail: string }) {
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth')
  }

  // Wire up copy buttons on this page
  useEffect(() => {
    function handleCopy(e: MouseEvent) {
      const btn = (e.target as HTMLElement).closest('[data-copy-url]') as HTMLElement | null
      if (!btn) return
      const url = btn.dataset.copyUrl
      if (!url) return
      navigator.clipboard.writeText(url).then(() => {
        const prev = btn.textContent
        btn.textContent = 'הועתק!'
        setTimeout(() => { btn.textContent = prev }, 1500)
      })
    }
    document.addEventListener('click', handleCopy)
    return () => document.removeEventListener('click', handleCopy)
  }, [])

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-gray-500 hidden sm:block">{userEmail}</span>
      <button
        onClick={signOut}
        className="text-sm text-gray-600 hover:text-gray-900 font-medium"
      >
        יציאה
      </button>
    </div>
  )
}
