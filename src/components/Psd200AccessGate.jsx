import { useCallback, useEffect, useRef, useState } from 'react'

const ALLOWED_EMAIL = 'iliastzouk@gmail.com'
const GOOGLE_SCRIPT = 'https://accounts.google.com/gsi/client'

export default function Psd200AccessGate({ children }) {
  const buttonRef = useRef(null)
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')
  const [credential, setCredential] = useState(() => {
    try { return sessionStorage.getItem('psd200_google_id_token') || '' } catch { return '' }
  })

  const verify = useCallback(async (idToken) => {
    const response = await fetch('/api/psd200-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || data.email !== ALLOWED_EMAIL) {
      try { sessionStorage.removeItem('psd200_google_id_token') } catch {}
      setCredential('')
      setStatus('denied')
      setMessage(data.error || 'Δεν επιτρέπεται η πρόσβαση με αυτόν τον λογαριασμό.')
      return false
    }
    try { sessionStorage.setItem('psd200_google_id_token', idToken) } catch {}
    setCredential(idToken)
    setStatus('authorized')
    setMessage('')
    return true
  }, [])

  useEffect(() => {
    let cancelled = false
    if (credential) {
      fetch('/api/psd200-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: credential }),
      }).then(async (r) => {
        const data = await r.json().catch(() => ({}))
        if (cancelled) return
        if (r.ok && data.email === ALLOWED_EMAIL) setStatus('authorized')
        else {
          try { sessionStorage.removeItem('psd200_google_id_token') } catch {}
          setCredential('')
          setStatus('login')
          setMessage('Η σύνδεση έληξε. Συνδέσου ξανά με τον επιτρεπόμενο λογαριασμό.')
        }
      }).catch(() => {
        if (!cancelled) { setStatus('login'); setMessage('Δεν ήταν δυνατός ο έλεγχος σύνδεσης.') }
      })
      return () => { cancelled = true }
    }
    setStatus('login')
  }, [credential])

  useEffect(() => {
    if (status !== 'login' && status !== 'denied') return
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId) {
      setMessage('Η σύνδεση Google δεν έχει ρυθμιστεί ακόμη για την παραγωγική εφαρμογή.')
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
        <h2 className="font-semibold text-slate-900 dark:text-white">Προσωπική πρόσβαση PSD200</h2>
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
