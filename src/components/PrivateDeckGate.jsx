import { useCallback, useEffect, useRef, useState } from 'react'

const ALLOWED_EMAIL = 'iliastzouk@gmail.com'
const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'
/** Μια σελίδα μπορεί να έχει δύο αρχεία: η σύνδεση στο ένα παράθυρο ξεκλειδώνει και τα υπόλοιπα. */
const SIGNED_IN_EVENT = 'private-deck-signed-in'

export default function PrivateDeckGate({ courseLabel, children }) {
  const buttonRef = useRef(null)
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  const checkSession = useCallback(async () => {
    try {
      const response = await fetch('/api/psd200-auth', { credentials: 'same-origin', cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (response.ok && data.email === ALLOWED_EMAIL) {
        setStatus('authorized')
        setMessage('')
      } else {
        setStatus('login')
      }
    } catch {
      setStatus('login')
      setMessage('Δεν ήταν δυνατός ο έλεγχος σύνδεσης. Δοκίμασε ξανά.')
    }
  }, [])

  const verify = useCallback(async (idToken) => {
    try {
      const response = await fetch('/api/psd200-auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.email !== ALLOWED_EMAIL) {
        setStatus('denied')
        setMessage(data.error || 'Δεν επιτρέπεται η πρόσβαση με αυτόν τον λογαριασμό.')
        return
      }
      setStatus('authorized')
      setMessage('')
      window.dispatchEvent(new Event(SIGNED_IN_EVENT))
    } catch {
      setStatus('denied')
      setMessage('Δεν ήταν δυνατή η επαλήθευση του λογαριασμού.')
    }
  }, [])

  useEffect(() => {
    checkSession()
    window.addEventListener(SIGNED_IN_EVENT, checkSession)
    return () => window.removeEventListener(SIGNED_IN_EVENT, checkSession)
  }, [checkSession])

  useEffect(() => {
    if (status !== 'login' && status !== 'denied') return
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId) {
      setMessage('Η σύνδεση Google δεν έχει ρυθμιστεί ακόμη για την εφαρμογή.')
      return
    }
    let cancelled = false
    const render = () => {
      if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential: idToken }) => {
          setStatus('checking')
          await verify(idToken)
        },
      })
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', width: 280,
      })
    }
    if (window.google?.accounts?.id) render()
    else {
      const existing = document.querySelector('script[data-google-identity]')
      if (existing) existing.addEventListener('load', render, { once: true })
      else {
        const script = document.createElement('script')
        script.src = GOOGLE_SCRIPT
        script.async = true
        script.defer = true
        script.dataset.googleIdentity = 'true'
        script.onload = render
        script.onerror = () => setMessage('Δεν ήταν δυνατή η φόρτωση της σύνδεσης Google.')
        document.head.appendChild(script)
      }
    }
    return () => { cancelled = true }
  }, [status, verify])

  if (status === 'authorized') return children

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3" aria-live="polite">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="text-xl">🔒</span>
        <h2 className="font-semibold text-slate-900 dark:text-white">Προσωπική πρόσβαση {courseLabel}</h2>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Οι διαφάνειες αυτής της ενότητας είναι διαθέσιμες μόνο στον εξουσιοδοτημένο λογαριασμό Google.
      </p>
      {message && <p className="text-sm text-amber-700 dark:text-amber-300">{message}</p>}
      {status === 'checking' || status === 'loading'
        ? <p className="text-sm text-slate-500">Έλεγχος σύνδεσης…</p>
        : <div ref={buttonRef} />}
      {status === 'denied' && <p className="text-xs text-slate-500">Επιτρεπόμενος λογαριασμός: {ALLOWED_EMAIL}</p>}
    </section>
  )
}
