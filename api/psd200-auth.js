import {
  clearPsd200Session,
  isSameOrigin,
  setPsd200Session,
  verifyGoogleIdToken,
  verifyPsd200Session,
} from '../src/server/psd200Auth.js'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Vary', 'Cookie')
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request rejected.' })

  if (req.method === 'GET') {
    const session = await verifyPsd200Session(req)
    if (!session.ok) {
      clearPsd200Session(res)
      return res.status(session.status).json({ ok: false, error: session.error })
    }
    return res.status(200).json({ ok: true, email: session.email })
  }

  if (req.method === 'DELETE') {
    clearPsd200Session(res)
    return res.status(200).json({ ok: true })
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, DELETE')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : ''
  const verified = await verifyGoogleIdToken(idToken)
  if (!verified.ok) {
    clearPsd200Session(res)
    return res.status(verified.status).json({ error: verified.error })
  }

  setPsd200Session(res, idToken, verified.expiresAt)
  return res.status(200).json({ ok: true, email: verified.email, expiresAt: verified.expiresAt })
}
