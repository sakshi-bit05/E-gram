const mongoose = require('mongoose')

const TokenStatusSchema = new mongoose.Schema(
  {
    tokenId: { type: String, required: true, unique: true, index: true },
    applicationId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    status: {
      type: String,
      enum: ['Pending', 'Under Verification', 'Verified', 'Processing', 'Completed'],
      default: 'Pending',
      index: true,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('TokenStatus', TokenStatusSchema)

