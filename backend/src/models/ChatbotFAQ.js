const mongoose = require('mongoose')

const ChatbotFAQSchema = new mongoose.Schema(
  {
    questionEN: { type: String, required: true, trim: true },
    answerEN: { type: String, required: true },
    questionMR: { type: String, required: true, trim: true },
    answerMR: { type: String, required: true },
  },
  { timestamps: true }
)

module.exports = mongoose.model('ChatbotFAQ', ChatbotFAQSchema)

