import { put } from '@vercel/blob'
import { privateDeckFor } from '../src/server/privateDecks.js'
import { isSameOrigin, verifyPsd200Session } from '../src/server/psd200Auth.js'

export const config = { api: { bodyParser: false } }

const MAX_PDF_BYTES = 8 * 1024 * 1024

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_PDF_BYTES) throw new Error('FILE_TOO_LARGE')
    chunks.push(Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Cross-origin request rejected.' })
  const session = await verifyPsd200Session(req)
  if (!session.ok) return res.status(session.status).json({ error: session.error })
  const deck = privateDeckFor(req)
  if (!deck) return res.status(404).json({ error: 'Unknown slide deck.' })

  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/pdf') return res.status(415).json({ error: 'Please upload a PDF file.' })

  let body
  try {
    body = await readBody(req)
  } catch (error) {
    if (error.message === 'FILE_TOO_LARGE') return res.status(413).json({ error: 'The PDF must be 8 MB or smaller.' })
    return res.status(400).json({ error: 'Could not read the uploaded file.' })
  }
  if (body.length < 5 || body.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return res.status(400).json({ error: 'The selected file is not a valid PDF.' })
  }

  try {
    const blob = await put(deck.pathname, body, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/pdf',
    })
    return res.status(200).json({ ok: true, pathname: blob.pathname })
  } catch {
    return res.status(502).json({ error: 'The private slide file could not be stored.' })
  }
}
