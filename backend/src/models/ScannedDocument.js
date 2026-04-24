const mongoose = require('mongoose')

const ScannedDocumentSchema = new mongoose.Schema(
  {
    tokenId: { type: String, required: true, unique: true, index: true },
    fileName: { type: String, required: true },
    dataUrl: { type: String, required: true }, // PDF base64 data URL
  },
  { timestamps: true }
)

module.exports = mongoose.model('ScannedDocument', ScannedDocumentSchema)

