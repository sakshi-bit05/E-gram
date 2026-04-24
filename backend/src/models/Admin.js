const mongoose = require('mongoose')

const AdminSchema = new mongoose.Schema(
  {
    adminName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, sparse: true },
    username: { type: String, required: false, trim: true, unique: true, sparse: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin'], default: 'admin' },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Admin', AdminSchema)

