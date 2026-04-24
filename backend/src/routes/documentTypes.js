const express = require('express')

const DocumentType = require('../models/DocumentType')

const router = express.Router()

router.get('/', async (req, res) => {
  try {
    const list = await DocumentType.find({}).sort({ docTypeEn: 1 }).lean()
    return res.json({ documentTypes: list })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

