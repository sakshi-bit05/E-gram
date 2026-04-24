const express = require('express')
const multer = require('multer')
const fs = require('fs')
const path = require('path')

const auth = require('../middleware/auth')
const Application = require('../models/Application')
const DocumentType = require('../models/DocumentType')

const router = express.Router()

const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '')
      const base = path.basename(file.originalname || 'document', ext).replace(/[^a-zA-Z0-9-_]/g, '_')
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${base}${ext}`
      cb(null, uniqueName)
    },
  }),
  limits: { fileSize: 12 * 1024 * 1024 },
})

function withDocumentUrls(app, req) {
  const host = `${req.protocol}://${req.get('host')}`
  const uploadedDocuments = (app.uploadedDocuments || []).map((doc) => {
    const normalizedPath = typeof doc.filePath === 'string' ? doc.filePath.replace(/\\/g, '/') : ''
    const fileUrl = normalizedPath ? `${host}${normalizedPath}` : null
    return { ...doc, fileUrl }
  })
  return { ...app, uploadedDocuments }
}

router.get('/me', auth(['user']), async (req, res) => {
  try {
    const { userId } = req.auth
    const apps = await Application.find({ userId })
      .sort({ createdAt: -1 })
      .lean()
    return res.json({ applications: apps.map((app) => withDocumentUrls(app, req)) })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

// User submits application + uploads required documents.
//
// Expected multipart/form-data:
// - docId (url param)
// - formDownloaded: boolean
// - uploadedDocuments: JSON string like: [{ requiredId, fileName? }, ...]
// - files: array of uploaded files with same order as uploadedDocuments
router.post(
  '/submit/:docId',
  auth(['user']),
  upload.array('files'),
  async (req, res) => {
    try {
      const { userId, userName } = req.auth
      const { docId } = req.params
      const { formDownloaded, uploadedDocuments } = req.body || {}

      if (formDownloaded !== 'true' && formDownloaded !== true) {
        return res.status(400).json({ error: 'Application form download is mandatory.' })
      }

      const doc = await DocumentType.findOne({ docId })
      if (!doc) return res.status(404).json({ error: 'Invalid document type.' })

      let parsed = []
      try {
        parsed = typeof uploadedDocuments === 'string' ? JSON.parse(uploadedDocuments) : uploadedDocuments
      } catch {
        return res.status(400).json({ error: 'Invalid uploadedDocuments JSON.' })
      }

      if (!Array.isArray(parsed) || parsed.length === 0) {
        return res.status(400).json({ error: 'No documents uploaded.' })
      }

      if (!req.files || req.files.length !== parsed.length) {
        return res.status(400).json({
          error: 'Number of files must match uploadedDocuments entries.',
        })
      }

      const uploaded = req.files.map((file, idx) => {
        const meta = parsed[idx] || {}
        return {
          requiredId: meta.requiredId,
          fileName: meta.fileName || file.originalname,
          filePath: `/uploads/${file.filename}`,
        }
      })

      const app = await Application.create({
        userId,
        applicantName: userName,
        docId: doc.docId,
        docTypeEn: doc.docTypeEn,
        docTypeMr: doc.docTypeMr,
        status: 'Pending',
        tokenId: null,
        formDownloaded: true,
        uploadedDocuments: uploaded,
        createdAt: new Date(),
      })

      return res.status(201).json({ applicationId: app._id, message: 'Submitted successfully' })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err)
      return res.status(500).json({ error: 'Internal Server Error' })
    }
  }
)

module.exports = router

