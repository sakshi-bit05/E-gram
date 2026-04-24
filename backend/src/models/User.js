const mongoose = require('mongoose')

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true, sparse: true },
    mobile: { type: String, required: true, trim: true, unique: true, sparse: true },
    address: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user'], default: 'user' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

module.exports = mongoose.model('User', UserSchema)

