const ALLOWED_EMAIL = 'iliastzouk@gmail.com'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const clientId = process.env.VITE_GOOGLE_CLIENT_ID
  if (!clientId) return res.status(503).json({ error: 'Google Sign-In is not configured.' })

  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : ''
  if (!idToken || idToken.length > 10000) return res.status(400).json({ error: 'Missing or invalid Google credential.' })

  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`)
    if (!response.ok) return res.status(401).json({ error: 'Invalid or expired Google credential.' })
    const claims = await response.json()
    const validIssuer = claims.iss === 'https://accounts.google.com' || claims.iss === 'accounts.google.com'
    const validAudience = claims.aud === clientId
    const verifiedEmail = String(claims.email || '').toLowerCase()
    const emailVerified = claims.email_verified === true || claims.email_verified === 'true'

    if (!validIssuer || !validAudience || !emailVerified || verifiedEmail !== ALLOWED_EMAIL) {
      return res.status(403).json({ error: 'Access is restricted to the authorized Google account.' })
    }

    return res.status(200).json({ ok: true, email: ALLOWED_EMAIL, expiresAt: Number(claims.exp) || null })
  } catch {
    return res.status(502).json({ error: 'Could not verify Google credential.' })
  }
}
