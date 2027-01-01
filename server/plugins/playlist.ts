import { byteRange } from '~~/scripts/byte-range.mjs'

// A static host normally serves this file directly. When Nitro handles the
// asset itself it returns a complete buffer, even for an audio seek request.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('beforeResponse', (event, response) => {
    if (event.path.split('?')[0] !== '/media/midnight-focus.mp3') return
    const { req, res } = event.node
    const body = response.body
    if (res.statusCode !== 200 || !(body instanceof Uint8Array)) return
    res.setHeader('Accept-Ranges', 'bytes')
    if (req.method !== 'GET' || req.headers['if-range']) return
    const range = byteRange(req.headers.range, body.byteLength)
    if (!range.contentRange) return
    res.statusCode = range.status
    res.setHeader('Content-Range', range.contentRange)
    res.setHeader('Content-Length', range.end - range.start + 1)
    response.body = body.subarray(range.start, range.end + 1)
  })
})
