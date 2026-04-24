const bcrypt = require('bcryptjs')

const Admin = require('../models/Admin')
const DocumentType = require('../models/DocumentType')
const ChatbotFAQ = require('../models/ChatbotFAQ')

const DEFAULT_ADMIN = {
  adminName: 'Gram Panchayat Admin',
  email: 'admin@gram',
  password: 'Admin@123',
}

const DOCS = [
  {
    docId: 'residence',
    docTypeEn: 'Residence Certificate',
    docTypeMr: 'रहिवासी दाखला',
    requiredDocKeys: ['applicationForm', 'aadhaar', 'voter', 'ration', 'address', 'photo'],
    requiredDocs: [
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज (Application Form)' },
      { requiredId: 'aadhaar', en: 'Aadhaar Card / Identity Proof', mr: 'आधार कार्ड / ओळखपत्र' },
      { requiredId: 'voter', en: 'Voter ID', mr: 'मतदान ओळखपत्र (Voter ID)' },
      { requiredId: 'ration', en: 'Ration Card', mr: 'रेशन कार्ड' },
      { requiredId: 'address', en: 'Electricity Bill / Water Bill (Address Proof)', mr: 'वीज बिल / पाणी बिल (पत्ता पुरावा)' },
      { requiredId: 'photo', en: 'Passport Size Photo', mr: 'पासपोर्ट साईज फोटो' },
    ],
  },
  {
    docId: 'birth',
    docTypeEn: 'Birth Certificate',
    docTypeMr: 'जन्म दाखला',
    requiredDocKeys: ['hospital', 'parentsAadhaar', 'ration', 'applicationForm', 'affidavit'],
    requiredDocs: [
      { requiredId: 'hospital', en: 'Hospital slip / Discharge summary', mr: 'जन्माची नोंद (Hospital slip / Discharge summary)' },
      { requiredId: 'parentsAadhaar', en: 'Parents Aadhaar Cards', mr: 'आई-वडिलांचे आधार कार्ड' },
      { requiredId: 'ration', en: 'Ration Card / Family Records', mr: 'रेशन कार्ड / कुटुंब नोंद' },
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'affidavit', en: 'Affidavit (if late registration)', mr: 'प्रतिज्ञापत्र (Affidavit) if late registration' },
    ],
  },
  {
    docId: 'death',
    docTypeEn: 'Death Certificate',
    docTypeMr: 'मृत्यू दाखला',
    requiredDocKeys: ['medical', 'aadhaar', 'applicationForm', 'relativeId'],
    requiredDocs: [
      { requiredId: 'medical', en: 'Hospital death certificate / Doctor’s certificate', mr: 'हॉस्पिटलचे मृत्यू प्रमाणपत्र / डॉक्टरचे सर्टिफिकेट' },
      { requiredId: 'aadhaar', en: 'Deceased Aadhaar Card', mr: 'मृत व्यक्तीचा आधार कार्ड' },
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'relativeId', en: 'Relative’s identity proof', mr: 'नातेवाईकाचे ओळखपत्र' },
    ],
  },
  {
    docId: 'domicile',
    docTypeEn: 'Domicile Certificate',
    docTypeMr: 'निवासी प्रमाणपत्र',
    requiredDocKeys: ['applicationForm', 'aadhaar', 'school', 'yearsProof', 'birth', 'photo'],
    requiredDocs: [
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { requiredId: 'school', en: 'School leaving certificate', mr: 'शाळा सोडल्याचा दाखला' },
      { requiredId: 'yearsProof', en: 'Proof of residence for 15 years', mr: '15 वर्षे वास्तव्याचा पुरावा' },
      { requiredId: 'birth', en: 'Birth certificate', mr: 'जन्म दाखला' },
      { requiredId: 'photo', en: 'Passport size photo', mr: 'फोटो' },
    ],
  },
  {
    docId: 'eightA',
    docTypeEn: '8A (Property/Family Record)',
    docTypeMr: '8A (कुटुंब नोंद / मालमत्ता संबंधित)',
    requiredDocKeys: ['applicationForm', 'sevenTwelve', 'aadhaar', 'ration', 'propertyDocs'],
    requiredDocs: [
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'sevenTwelve', en: '7/12 Extract', mr: '7/12 उतारा' },
      { requiredId: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { requiredId: 'ration', en: 'Ration Card / Family record', mr: 'रेशन कार्ड' },
      { requiredId: 'propertyDocs', en: 'Property-related documents', mr: 'मालमत्ता संबंधित कागदपत्रे' },
    ],
  },
  {
    docId: 'building',
    docTypeEn: 'Building Permission',
    docTypeMr: 'बांधकाम परवाना',
    requiredDocKeys: ['applicationForm', 'sevenTwelve', 'plan', 'aadhaar', 'tax', 'noc'],
    requiredDocs: [
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'sevenTwelve', en: '7/12 Extract / Ownership proof', mr: '7/12 उतारा / मालकी हक्काचा पुरावा' },
      { requiredId: 'plan', en: 'Building plan (Map)', mr: 'नकाशा (Building Plan)' },
      { requiredId: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { requiredId: 'tax', en: 'Tax receipt (Property tax)', mr: 'कर पावती' },
      { requiredId: 'noc', en: 'NOC (if required)', mr: 'NOC if required' },
    ],
  },
  {
    docId: 'marriage',
    docTypeEn: 'Marriage Certificate',
    docTypeMr: 'विवाह नोंदणी प्रमाणपत्र',
    requiredDocKeys: [
      'applicationForm',
      'coupleAadhaar',
      'couplePhoto',
      'weddingPhotos',
      'invitation',
      'witness',
      'ageProof',
    ],
    requiredDocs: [
      { requiredId: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { requiredId: 'coupleAadhaar', en: 'Bride & Groom Aadhaar cards', mr: 'वधू-वरांचे आधार कार्ड' },
      { requiredId: 'couplePhoto', en: 'Bride & Groom Photos', mr: 'वधू-वरांचे फोटो' },
      { requiredId: 'weddingPhotos', en: 'Wedding photos', mr: 'विवाहाचे फोटो' },
      { requiredId: 'invitation', en: 'Wedding invitation letter', mr: 'लग्नाचे निमंत्रण पत्र' },
      { requiredId: 'witness', en: 'Witness identity proof', mr: 'साक्षीदारांचे ओळखपत्र' },
      { requiredId: 'ageProof', en: 'Birth certificate / age proof', mr: 'जन्म दाखला / वयाचा पुरावा' },
    ],
  },
]

const DEFAULT_FAQS = [
  {
    questionEN: 'How to apply?',
    answerEN:
      'Go to “Apply for Document”, select your document type, download the application form, fill it, upload required files, and submit.',
    questionMR: 'अर्ज कसा करायचा?',
    answerMR:
      '“डॉक्युमेंटसाठी अर्ज” ला जा, डॉक्युमेंट निवडा, अर्ज फॉर्म डाउनलोड करून भरून घ्या, आवश्यक फाईल्स अपलोड करा आणि सबमिट करा.',
  },
  {
    questionEN: 'Which documents are required?',
    answerEN:
      'Required documents depend on the selected document type. The checklist appears automatically after you download the form.',
    questionMR: 'कोणती कागदपत्रे लागतात?',
    answerMR:
      'निवडलेल्या डॉक्युमेंटनुसार आवश्यक कागदपत्रे बदलतात. फॉर्म डाउनलोड केल्यानंतर यादी दिसते.',
  },
  {
    questionEN: 'How to track my application?',
    answerEN:
      'After verification and token generation, use the “Track Application” page and enter your Token ID to see status and scanned copy (when completed).',
    questionMR: 'अर्ज ट्रॅक कसा करायचा?',
    answerMR:
      'पडताळणीनंतर टोकन मिळाल्यावर “अर्ज ट्रॅक करा” पेजवर जा आणि टोकन आयडी टाका. स्टेटस आणि पूर्ण झाल्यावर स्कॅन कॉपी दिसेल.',
  },
]

let seeded = false

async function seedOnce() {
  if (seeded) return
  seeded = true

  // Default admin
  const admin = await Admin.findOne({ email: DEFAULT_ADMIN.email })
  if (!admin) {
    const passwordHash = await bcrypt.hash(DEFAULT_ADMIN.password, 10)
    await Admin.create({
      adminName: DEFAULT_ADMIN.adminName,
      email: DEFAULT_ADMIN.email,
      username: DEFAULT_ADMIN.email,
      passwordHash,
      role: 'admin',
    })
  }

  // Document types
  const existing = await DocumentType.countDocuments()
  if (!existing) {
    await DocumentType.insertMany(DOCS)
  }

  // Default FAQs
  const faqCount = await ChatbotFAQ.countDocuments()
  if (!faqCount) {
    await ChatbotFAQ.insertMany(DEFAULT_FAQS)
  }

  // NOTE: application forms are uploaded by admin. We intentionally don't seed PDFs here.
}

module.exports = { seedOnce }

