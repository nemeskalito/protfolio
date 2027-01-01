// Seek requests sent by audio elements. Ignore unsupported multipart ranges.
/**
 * @param {string | undefined} header
 * @param {number} size
 */
export function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header?.trim() || '')
  if (match && (match[1] || match[2])) {
    const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
    const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
    if (start > end) return { status: 416, start: 0, end: -1, contentRange: 'bytes */' + size }
    return { status: 206, start, end, contentRange: 'bytes ' + start + '-' + end + '/' + size }
  }
  return { status: 200, start: 0, end: size - 1 }
}
