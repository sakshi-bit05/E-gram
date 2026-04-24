const express = require('express')

const authRoutes = require('./auth')
const userApplicationRoutes = require('./applications')
const documentTypeRoutes = require('./documentTypes')
const formsRoutes = require('./forms')
const tokenRoutes = require('./tokens')
const adminRoutes = require('./admin')
const chatbotRoutes = require('./chatbot')

const router = express.Router()

router.use('/auth', authRoutes)
router.use('/applications', userApplicationRoutes)
router.use('/document-types', documentTypeRoutes)
router.use('/forms', formsRoutes)
router.use('/tokens', tokenRoutes)
router.use('/admin', adminRoutes)
router.use('/chatbot', chatbotRoutes)

module.exports = router

