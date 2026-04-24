const mongoose = require('mongoose')

const ApplicationFormSchema = new mongoose.Schema(
  {
    docId: { type: String, required: true, unique: true, index: true },
    fileName: { type: String, required: true },
    dataUrl: { type: String, required: true }, // PDF base64 data URL
  },
  { timestamps: true }
)

module.exports = mongoose.model('ApplicationForm', ApplicationFormSchema)

