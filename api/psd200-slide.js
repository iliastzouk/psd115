import { get, head } from '@vercel/blob'
import { verifyPsd200Session } from '../src/server/psd200Auth.js'

const PATHNAME = 'psd200/week1/source.pdf'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Vary', 'Cookie')

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return res.status(405).end()
  }

  const session = await verifyPsd200Session(req)
  if (!session.ok) return res.status(session.status).json({ error: session.error })

  try {
    if (req.method === 'HEAD') {
      const metadata = await head(PATHNAME, { access: 'private' })
      if (!metadata) return res.status(404).end()
      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader('Content-Length', String(metadata.size))
      res.setHeader('ETag', metadata.etag)
      return res.status(200).end()
    }

    const file = await get(PATHNAME, { access: 'private' })
    if (!file) return res.status(404).json({ error: 'The private Week 1 PDF has not been uploaded yet.' })
    const body = Buffer.from(await new Response(file.stream).arrayBuffer())
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Length', String(body.length))
    res.setHeader('Content-Disposition', 'inline; filename="PSD200-Week-1.pdf"')
    res.setHeader('ETag', file.blob.etag)
    return res.status(200).end(body)
  } catch {
    return res.status(502).json({ error: 'Could not read the private slide PDF.' })
  }
}
