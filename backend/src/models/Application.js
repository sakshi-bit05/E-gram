const mongoose = require('mongoose')

const UploadedDocumentSchema = new mongoose.Schema(
  {
    requiredId: { type: String, required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
  },
  { _id: false }
)

const ApplicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    applicantName: { type: String, required: true, trim: true },

    docId: { type: String, required: true, index: true },
    docTypeEn: { type: String, required: true },
    docTypeMr: { type: String, required: true },

    status: {
      type: String,
      enum: ['Pending', 'Under Verification', 'Verified', 'Processing', 'Completed'],
      default: 'Pending',
      index: true,
    },
    tokenId: { type: String, default: null, index: true },

    formDownloaded: { type: Boolean, default: false },
    onlineFormDownloadStatus: { type: String, default: 'Downloaded' },

    uploadedDocuments: { type: [UploadedDocumentSchema], default: [] },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
)

module.exports = mongoose.model('Application', ApplicationSchema)

