const express = require('express')

const Application = require('../models/Application')
const ScannedDocument = require('../models/ScannedDocument')

const router = express.Router()

router.get('/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params
    const app = await Application.findOne({ tokenId }).lean()
    if (!app) return res.status(404).json({ error: 'Token not found.' })

    const scanned = await ScannedDocument.findOne({ tokenId }).lean()

    return res.json({
      application: app,
      scannedDocument: scanned || null,
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

