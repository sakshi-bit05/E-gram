const express = require('express')
const multer = require('multer')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const auth = require('../middleware/auth')
const Admin = require('../models/Admin')
const Application = require('../models/Application')
const DocumentType = require('../models/DocumentType')
const ApplicationForm = require('../models/ApplicationForm')
const ScannedDocument = require('../models/ScannedDocument')
const TokenStatus = require('../models/TokenStatus')

const { bufferToDataUrl } = require('../utils/files')
const router = express.Router()

const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 16 * 1024 * 1024 },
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

function signToken(payload) {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me'
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

function createTokenId() {
  const part = Math.random().toString(36).slice(2, 7).toUpperCase()
  const tail = Date.now().toString().slice(-4)
  return `GP-${part}-${tail}`
}

router.post('/login', async (req, res) => {
  try {
    const { emailOrUsername, password } = req.body || {}
    if (!emailOrUsername || !password) {
      return res.status(400).json({ error: 'Missing credentials.' })
    }

    const admin = await Admin.findOne({
      $or: [
        { email: emailOrUsername.toLowerCase().trim() },
        { username: emailOrUsername },
      ],
    })
    if (!admin) return res.status(401).json({ error: 'Invalid credentials.' })

    const ok = await bcrypt.compare(password, admin.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials.' })

    const token = signToken({ role: 'admin', adminId: admin._id, adminName: admin.adminName })
    return res.json({ token })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.get('/requests', auth(['admin']), async (req, res) => {
  try {
    const { status } = req.query || {}
    const q = status
      ? { status }
      : { status: { $in: ['Pending', 'Under Verification'] } }

    const apps = await Application.find(q)
      .sort({ createdAt: -1 })
      .lean()

    return res.json({ applications: apps.map((app) => withDocumentUrls(app, req)) })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.get('/requests/:applicationId', auth(['admin']), async (req, res) => {
  try {
    const { applicationId } = req.params
    const app = await Application.findById(applicationId).lean()
    if (!app) return res.status(404).json({ error: 'Application not found.' })
    return res.json({ application: withDocumentUrls(app, req) })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/requests/:applicationId/verify', auth(['admin']), async (req, res) => {
  try {
    const { applicationId } = req.params
    const { decision } = req.body || {}

    if (!['approve', 'reject', 'resubmit'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid decision.' })
    }

    const app = await Application.findById(applicationId)
    if (!app) return res.status(404).json({ error: 'Application not found.' })

    if (decision === 'approve') {
      app.status = 'Verified'
      app.onlineFormDownloadStatus = app.onlineFormDownloadStatus || 'Downloaded'
    } else if (decision === 'reject') {
      app.status = 'Pending'
      app.tokenId = null
      await TokenStatus.deleteMany({ applicationId: app._id }).catch(() => {})
    } else if (decision === 'resubmit') {
      app.status = 'Under Verification'
    }

    await app.save()
    return res.json({ message: 'Verification updated.' })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/tokens/generate', auth(['admin']), async (req, res) => {
  try {
    const { applicationId } = req.body || {}
    if (!applicationId) return res.status(400).json({ error: 'applicationId required.' })

    const app = await Application.findById(applicationId)
    if (!app) return res.status(404).json({ error: 'Application not found.' })
    if (app.status !== 'Verified') {
      return res.status(400).json({ error: 'Application must be Verified before token generation.' })
    }
    if (app.tokenId) {
      return res.status(409).json({ error: 'Token already generated.' })
    }

    const tokenId = createTokenId()

    app.tokenId = tokenId
    app.status = 'Processing'
    await app.save()

    await TokenStatus.create({
      tokenId,
      applicationId: app._id,
      status: 'Processing',
    })

    return res.status(201).json({ tokenId })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/tokens/:tokenId/status', auth(['admin']), async (req, res) => {
  try {
    const { tokenId } = req.params
    const { status } = req.body || {}

    if (!status) return res.status(400).json({ error: 'status required.' })

    const token = await TokenStatus.findOne({ tokenId })
    if (!token) return res.status(404).json({ error: 'Token not found.' })

    token.status = status
    await token.save()

    await Application.updateOne({ tokenId }, { status }).catch(() => {})

    return res.json({ message: 'Token status updated.' })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post(
  '/scanned-documents/upload',
  auth(['admin']),
  uploadPdf.single('file'),
  async (req, res) => {
    try {
      const { tokenId } = req.body || {}
      if (!tokenId) return res.status(400).json({ error: 'tokenId required.' })
      if (!req.file) return res.status(400).json({ error: 'file required.' })

      const dataUrl = bufferToDataUrl(req.file.buffer, req.file.mimetype, req.file.originalname)

      await ScannedDocument.findOneAndUpdate(
        { tokenId },
        { tokenId, fileName: req.file.originalname, dataUrl },
        { upsert: true, new: true }
      )

      await Application.updateOne({ tokenId }, { status: 'Completed' }).catch(() => {})
      await TokenStatus.updateOne({ tokenId }, { status: 'Completed' }).catch(() => {})

      return res.json({ message: 'Scanned copy uploaded.' })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err)
      return res.status(500).json({ error: 'Internal Server Error' })
    }
  }
)

// Admin: manage application forms PDF per document type.
router.get('/forms', auth(['admin']), async (req, res) => {
  try {
    const forms = await ApplicationForm.find({}).lean()
    return res.json({ forms })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post(
  '/forms/:docId',
  auth(['admin']),
  uploadPdf.single('file'),
  async (req, res) => {
    try {
      const { docId } = req.params
      const doc = await DocumentType.findOne({ docId })
      if (!doc) return res.status(404).json({ error: 'Invalid docId.' })
      if (!req.file) return res.status(400).json({ error: 'file required.' })

      const dataUrl = bufferToDataUrl(req.file.buffer, req.file.mimetype, req.file.originalname)

      const up = await ApplicationForm.findOneAndUpdate(
        { docId },
        { docId, fileName: req.file.originalname, dataUrl },
        { upsert: true, new: true }
      )

      return res.status(201).json({ message: 'Form uploaded.', form: up })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err)
      return res.status(500).json({ error: 'Internal Server Error' })
    }
  }
)

router.put(
  '/forms/:docId',
  auth(['admin']),
  uploadPdf.single('file'),
  async (req, res) => {
    try {
      const { docId } = req.params
      const doc = await DocumentType.findOne({ docId })
      if (!doc) return res.status(404).json({ error: 'Invalid docId.' })
      if (!req.file) return res.status(400).json({ error: 'file required.' })

      const dataUrl = bufferToDataUrl(req.file.buffer, req.file.mimetype, req.file.originalname)

      const up = await ApplicationForm.findOneAndUpdate(
        { docId },
        { docId, fileName: req.file.originalname, dataUrl },
        { upsert: true, new: true }
      )

      return res.json({ message: 'Form updated.', form: up })
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(err)
      return res.status(500).json({ error: 'Internal Server Error' })
    }
  }
)

router.delete('/forms/:docId', auth(['admin']), async (req, res) => {
  try {
    const { docId } = req.params
    await ApplicationForm.deleteOne({ docId })
    return res.json({ message: 'Form deleted.' })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

