const express = require('express')

const auth = require('../middleware/auth')
const ChatbotFAQ = require('../models/ChatbotFAQ')

const router = express.Router()

router.get('/faqs', async (req, res) => {
  try {
    const faqs = await ChatbotFAQ.find({}).sort({ createdAt: -1 }).lean()
    return res.json({ faqs })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.post('/faqs', auth(['admin']), async (req, res) => {
  try {
    const { questionEN, answerEN, questionMR, answerMR } = req.body || {}
    if (!questionEN || !answerEN || !questionMR || !answerMR) {
      return res.status(400).json({ error: 'All fields are required.' })
    }

    const faq = await ChatbotFAQ.create({ questionEN, answerEN, questionMR, answerMR })
    return res.status(201).json({ faq })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

router.delete('/faqs/:faqId', auth(['admin']), async (req, res) => {
  try {
    const { faqId } = req.params
    await ChatbotFAQ.findByIdAndDelete(faqId)
    return res.json({ message: 'FAQ deleted.' })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

// Public chatbot answering endpoint (FAQ-based demo).
//
// Expected body:
// - message: string
// - lang: "en" | "mr"
//
// OpenAI/Dialogflow integration can replace this logic by calling your LLM and returning the generated answer.
router.post('/answer', async (req, res) => {
  try {
    const { message, lang } = req.body || {}
    if (!message) return res.status(400).json({ error: 'message is required.' })

    const faqs = await ChatbotFAQ.find({}).lean()
    const q = String(message).toLowerCase()

    // Simple keyword routing first
    if (q.includes('apply') || q.includes('अर्ज') || q.includes('कसा')) {
      const first = faqs[0]
      return res.json({
        answer:
          lang === 'mr' ? first?.answerMR || 'कृपया अर्जासाठी आवश्यक स्टेप्स पूर्ण करा.' : first?.answerEN || 'Please complete the application steps.',
      })
    }
    if (q.includes('document') || q.includes('documents') || q.includes('कागदपत्र')) {
      const second = faqs[1]
      return res.json({
        answer:
          lang === 'mr'
            ? second?.answerMR || 'आवश्यक कागदपत्रांची यादी Step 3 मध्ये दिसेल.'
            : second?.answerEN || 'Required documents appear in Step 3.',
      })
    }
    if (q.includes('track') || q.includes('ट्रॅक') || q.includes('token')) {
      const third = faqs[2]
      return res.json({
        answer:
          lang === 'mr'
            ? third?.answerMR || 'टोकन आयडी वापरून Tracking पेजवर स्टेटस पहा.'
            : third?.answerEN || 'Use Token ID on the Tracking page.',
      })
    }

    // Fallback: match any FAQ question keyword
    let best = null
    for (const f of faqs) {
      const question = lang === 'mr' ? f.questionMR : f.questionEN
      const words = String(question).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4)
      const hit = words.some((w) => q.includes(w))
      if (hit) {
        best = f
        break
      }
    }

    if (best) {
      return res.json({ answer: lang === 'mr' ? best.answerMR : best.answerEN })
    }

    return res.json({
      answer: lang === 'mr' ? 'कृपया अधिक स्पष्ट प्रश्न विचारा.' : 'Please ask a more specific question.',
    })
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err)
    return res.status(500).json({ error: 'Internal Server Error' })
  }
})

module.exports = router

