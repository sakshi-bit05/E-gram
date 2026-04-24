function bufferToDataUrl(buffer, mimeType, fileName = 'file') {
  // We store as data URL for easy UI preview/download.
  // For production, prefer storing to S3/GridFS and returning a URL.
  const base64 = buffer.toString('base64')
  const safeMime = mimeType || 'application/octet-stream'
  return `data:${safeMime};base64,${base64}`
}

module.exports = { bufferToDataUrl }

