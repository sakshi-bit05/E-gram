const mongoose = require('mongoose')

const DocumentTypeSchema = new mongoose.Schema(
  {
    docId: { type: String, required: true, unique: true, index: true },
    docTypeEn: { type: String, required: true },
    docTypeMr: { type: String, required: true },
    // Checklist shown in UI Step 3 (dynamic required upload table)
    requiredDocs: {
      type: [
        {
          requiredId: { type: String, required: true },
          en: { type: String, required: true },
          mr: { type: String, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('DocumentType', DocumentTypeSchema)

