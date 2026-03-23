const { asyncHandler } = require('../middleware/errors')

// POST /upload  — upload a single image, return URL
const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не загружен' })
  }

  const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`
  res.json({ url, filename: req.file.filename })
})

module.exports = { uploadImage }
