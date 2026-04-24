const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const User = require('../models/User')
const Admin = require('../models/Admin')

const router = express.Router()
const OTP_TTL_MS = 5 * 60 * 1000
const resetOtpStore = new Map()

function signToken(payload) {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me'
  return jwt.sign(payload, secret, { expiresIn: '7d' })
}

function normalizeIdentity(value) {
  return String(value || '').trim().toLowerCase()
}

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, mobile, address, password } = req.body || {}
    if (!fullName || !email || !mobile || !address || !password) {
      return res.status(400).json({ error: 'Missing required fields.' })
    }

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase().trim() }, { mobile: mobile.trim() }],
    })
    if (existing) {
      return res.status(409).json({ error: 'Email/mobile already registered.' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const user = await User.create({
      fullName,
      email: email.toLowerCase().trim(),
      mobile: mobile.trim(),
      address,
      passwordHash,
      role: 'user',
    })

    return res.status(201).json({
      userId: user._id,
      role: 'user',
      message: 'Registered successfully',
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/forgot-password/request', async (req, res) => {
  try {
    const { emailOrMobile } = req.body || {}
    if (!emailOrMobile) {
      return res.status(400).json({ error: 'Email or mobile is required.' })
    }

    const raw = String(emailOrMobile).trim()
    const q = raw.includes('@') ? { email: raw.toLowerCase() } : { mobile: raw }
    const user = await User.findOne(q)
    if (!user) return res.status(404).json({ error: 'Account not found.' })

    const otp = String(Math.floor(100000 + Math.random() * 900000))
    resetOtpStore.set(normalizeIdentity(raw), { otp, userId: String(user._id), expiresAt: Date.now() + OTP_TTL_MS })

    return res.json({
      message: 'OTP generated successfully.',
      otp, // demo-only simulation as requested
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { emailOrMobile, otp, newPassword } = req.body || {}
    if (!emailOrMobile || !otp || !newPassword) {
      return res.status(400).json({ error: 'Email/mobile, OTP, and new password are required.' })
    }

    const key = normalizeIdentity(emailOrMobile)
    const otpRow = resetOtpStore.get(key)
    if (!otpRow) return res.status(400).json({ error: 'OTP not found. Please request a new OTP.' })
    if (otpRow.expiresAt < Date.now()) {
      resetOtpStore.delete(key)
      return res.status(400).json({ error: 'OTP expired. Please request a new OTP.' })
    }
    if (String(otpRow.otp) !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid OTP.' })
    }

    const passwordHash = await bcrypt.hash(newPassword, 10)
    await User.updateOne({ _id: otpRow.userId }, { $set: { passwordHash } })
    resetOtpStore.delete(key)

    return res.json({ message: 'Password updated successfully.' })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { emailOrMobile, password } = req.body || {}
    if (!emailOrMobile || !password) {
      return res.status(400).json({ error: 'Missing credentials.' })
    }

    const q = emailOrMobile.includes('@')
      ? { email: emailOrMobile.toLowerCase().trim() }
      : { mobile: emailOrMobile.trim() }

    const user = await User.findOne(q)
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' })
    }

    const ok = await bcrypt.compare(password, user.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials.' })

    const token = signToken({
      role: user.role,
      userId: user._id,
      userName: user.fullName,
    })

    return res.json({ token })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

// Optional: admin login under auth (kept here for compatibility if you prefer)
router.post('/admin/login', async (req, res) => {
  try {
    const { usernameOrEmail, password } = req.body || {}
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ error: 'Missing credentials.' })
    }

    const admin = await Admin.findOne({
      $or: [
        { username: usernameOrEmail },
        { email: usernameOrEmail.toLowerCase().trim() },
      ],
    })

    if (!admin) return res.status(401).json({ error: 'Invalid credentials.' })

    const ok = await bcrypt.compare(password, admin.passwordHash)
    if (!ok) return res.status(401).json({ error: 'Invalid credentials.' })

    const token = signToken({
      role: 'admin',
      adminId: admin._id,
      adminName: admin.adminName,
    })

    return res.json({ token })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

