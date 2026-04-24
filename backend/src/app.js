const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')

const apiRouter = require('./routes')

const app = express()

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))
app.use('/uploads', express.static('uploads'))

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'e-gram-panchayat-backend' })
})

app.use('/api', apiRouter)

// Basic 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' })
})

// Basic error handler
app.use((err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error(err)
  res.status(500).json({ error: 'Internal Server Error' })
})

module.exports = app

