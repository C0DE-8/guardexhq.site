const multer = require('multer')

const MAX_IMAGE_BYTES = 8 * 1024 * 1024

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.mimetype)) {
      return callback(new Error('Upload a PNG, JPEG, WebP, or GIF image.'))
    }
    return callback(null, true)
  },
})

function handleImageUpload(req, res, next) {
  imageUpload.single('image')(req, res, (error) => {
    if (!error) return next()
    const tooLarge = error.code === 'LIMIT_FILE_SIZE'
    return res.status(tooLarge ? 413 : 400).json({
      error: tooLarge ? 'Images must be 8 MB or smaller.' : error.message || 'Could not read the uploaded image.',
    })
  })
}

function hasValidImageSignature(file) {
  const bytes = file.buffer
  if (file.mimetype === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (file.mimetype === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  if (file.mimetype === 'image/gif') return bytes.subarray(0, 6).toString('ascii').match(/^GIF8[79]a$/) !== null
  if (file.mimetype === 'image/webp') return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  return false
}

async function storeChatImage(db, file) {
  if (!hasValidImageSignature(file)) {
    const error = new Error('The uploaded file is not a valid supported image.')
    error.status = 400
    throw error
  }

  const uploaded = await db.uploadImage(file.buffer, {
    filename: file.originalname.slice(0, 255) || 'chat-image',
    contentType: file.mimetype,
  })
  if (!uploaded?.id || !uploaded.url) {
    if (uploaded?.id) await db.deleteImage(uploaded.id).catch(() => {})
    throw new Error('The DBMS Gateway did not return an image ID and URL.')
  }

  let imageUrl
  try {
    imageUrl = new URL(uploaded.url, `${db.dbmsUrl}/`).toString()
  } catch {
    await db.deleteImage(uploaded.id).catch(() => {})
    throw new Error('The DBMS Gateway returned an invalid image URL.')
  }

  return {
    id: String(uploaded.id),
    url: imageUrl,
    name: String(uploaded.originalName || file.originalname).slice(0, 255),
    mimeType: String(uploaded.mimeType || file.mimetype).slice(0, 100),
  }
}

module.exports = { handleImageUpload, storeChatImage }
