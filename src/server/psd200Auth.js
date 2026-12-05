export const PSD200_ALLOWED_EMAIL = 'iliastzouk@gmail.com'
const SESSION_COOKIE = 'psd200_session'

export function getCookie(req, name) {
  const raw = req.headers?.cookie || ''
  for (const part of raw.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim()
  }
  return ''
}

export function setPsd200Session(res, idToken, expiresAt) {
  const maxAge = Math.max(0, Math.min(3600, Number(expiresAt) - Math.floor(Date.now() / 1000)))
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${idToken}; Path=/api/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`)
}

export function clearPsd200Session(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/api/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`)
}

export function isSameOrigin(req) {
  const origin = req.headers?.origin
  if (!origin) return true
  const host = req.headers?.['x-forwarded-host'] || req.headers?.host
  const proto = req.headers?.['x-forwarded-proto'] || 'https'
  if (!host) return false
  try {
    return new URL(origin).origin === `${proto}://${host}`
  } catch {
    return false
  }
}

export async function verifyGoogleIdToken(idToken) {
  const clientId = process.env.VITE_GOOGLE_CLIENT_ID
  if (!clientId) return { ok: false, status: 503, error: 'Google Sign-In is not configured.' }
  if (typeof idToken !== 'string' || idToken.length < 100 || idToken.length > 10000) {
    return { ok: false, status: 400, error: 'Missing or invalid Google credential.' }
  }

  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`)
    if (!response.ok) return { ok: false, status: 401, error: 'Invalid or expired Google credential.' }
    const claims = await response.json()
    const issuerOK = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
    const audienceOK = claims.aud === clientId
    const email = String(claims.email || '').toLowerCase()
    const emailVerified = claims.email_verified === true || claims.email_verified === 'true'
    const expiresAt = Number(claims.exp) || 0
    const notExpired = expiresAt > Math.floor(Date.now() / 1000)
    if (!issuerOK || !audienceOK || !emailVerified || email !== PSD200_ALLOWED_EMAIL || !notExpired) {
      return { ok: false, status: 403, error: 'Access is restricted to the authorized Google account.' }
    }
    return { ok: true, email: PSD200_ALLOWED_EMAIL, expiresAt }
  } catch {
    return { ok: false, status: 502, error: 'Could not verify Google credential.' }
  }
}

export async function verifyPsd200Session(req) {
  const idToken = getCookie(req, SESSION_COOKIE)
  if (!idToken) return { ok: false, status: 401, error: 'Sign-in required.' }
  return verifyGoogleIdToken(idToken)
}
