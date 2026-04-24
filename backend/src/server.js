require('dotenv').config()

const mongoose = require('mongoose')
const app = require('./app')
const { seedOnce } = require('./seed/seedOnce')

const PORT = process.env.PORT || 5000
const MONGODB_URI = process.env.MONGODB_URI

if (!MONGODB_URI) {
  // eslint-disable-next-line no-console
  console.error('Missing MONGODB_URI in environment.')
  process.exit(1)
}

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    await seedOnce()
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`E-Gram backend running on http://localhost:${PORT}`)
    })
  })
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Mongo connection error:', err)
    process.exit(1)
  })

