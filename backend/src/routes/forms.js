const express = require('express')

const ApplicationForm = require('../models/ApplicationForm')

const router = express.Router()

router.get('/:docId', async (req, res) => {
  try {
    const { docId } = req.params
    const form = await ApplicationForm.findOne({ docId }).lean()
    if (!form) return res.status(404).json({ error: 'Form not available.' })

    return res.json({
      docId: form.docId,
      fileName: form.fileName,
      dataUrl: form.dataUrl,
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

