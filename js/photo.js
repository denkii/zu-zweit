// Draws the picture anew at a sensible size. That also drops the place and time stored in the file.
export async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', 0.82))
    if (!blob) throw new Error('empty')
    return blob
  } finally { URL.revokeObjectURL(url) }
}
