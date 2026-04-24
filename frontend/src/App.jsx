import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import {
  Bot,
  Building2,
  CheckCircle2,
  Copy,
  FileDown,
  FileUp,
  Info,
  LayoutDashboard,
  Lock,
  Mail,
  MessageSquare,
  Menu,
  Phone,
  RefreshCcw,
  Search,
  ShieldCheck,
  Sparkles,
  StepForward,
  Upload,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react'

import {
  loginAdmin,
  loginUser,
  registerUser,
  requestPasswordResetOtp,
  resetPasswordWithOtp,
  fetchMyApplications,
  fetchApplicationForm,
  fetchDocumentTypes,
  submitApplication,
  trackToken,
  answerChatbot,
  adminGetRequests,
  adminGetRequest,
  adminVerifyRequest,
  adminGenerateToken,
  adminUploadScanned,
  adminUpdateTokenStatus,
  adminGetForms,
  adminUploadForm,
  adminDeleteForm,
  fetchChatbotFaqs,
  adminCreateChatbotFaq,
  adminDeleteChatbotFaq,
} from './api'
import AboutPage from './About'

const STORAGE = {
  session: 'egpm_session',
  authToken: 'egpm_auth_token',
  applications: 'egpm_applications',
  forms: 'egpm_forms', // admin-managed application PDFs (base64)
  scanned: 'egpm_scannedDocuments', // tokenId -> { fileName, dataUrl }
  faqs: 'egpm_chatbotFAQs',
}

const DOCS = [
  {
    id: 'residence',
    docTypeEn: 'Residence Certificate',
    docTypeMr: 'रहिवासी दाखला',
    formTitleEn: 'Residence Certificate Application Form',
    formTitleMr: 'रहिवासी दाखल्यासाठी अर्ज',
    instructionsEn:
      'Download the application form, fill all required details, and submit the filled form at the Gram Panchayat office for verification.',
    instructionsMr:
      'अर्ज फॉर्म डाऊनलोड करा, आवश्यक माहिती भरा आणि पडताळणीसाठी ग्रामपंचायत कार्यालयात भरलेला अर्ज सादर करा.',
    requiredDocs: [
      { id: 'aadhaar', en: 'Aadhaar Card / Identity Proof', mr: 'आधार कार्ड / ओळखपत्र' },
      { id: 'voter', en: 'Voter ID', mr: 'मतदान ओळखपत्र (Voter ID)' },
      { id: 'ration', en: 'Ration Card', mr: 'रेशन कार्ड' },
      { id: 'address', en: 'Electricity Bill / Water Bill (Address Proof)', mr: 'वीज बिल / पाणी बिल (पत्ता पुरावा)' },
      { id: 'photo', en: 'Passport Size Photo', mr: 'पासपोर्ट साईज फोटो' },
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज (Application Form)' },
    ],
  },
  {
    id: 'birth',
    docTypeEn: 'Birth Certificate',
    docTypeMr: 'जन्म दाखला',
    formTitleEn: 'Birth Certificate Application Form',
    formTitleMr: 'जन्म दाखल्यासाठी अर्ज',
    instructionsEn:
      'Fill the details carefully. If it is a late registration, also attach the affidavit as mentioned in the checklist.',
    instructionsMr:
      'तपशील काळजीपूर्वक भरा. उशीर झाल्यास, दिलेल्या यादीप्रमाणे प्रतिज्ञापत्र जोडा.',
    requiredDocs: [
      { id: 'hospital', en: 'Hospital slip / Discharge summary', mr: 'जन्माची नोंद (Hospital slip / Discharge summary)' },
      { id: 'parentsAadhaar', en: 'Parents Aadhaar Cards', mr: 'आई-वडिलांचे आधार कार्ड' },
      { id: 'ration', en: 'Ration Card / Family Records', mr: 'रेशन कार्ड / कुटुंब नोंद' },
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'affidavit', en: 'Affidavit (if late registration)', mr: 'प्रतिज्ञापत्र (Affidavit) if late registration' },
    ],
  },
  {
    id: 'death',
    docTypeEn: 'Death Certificate',
    docTypeMr: 'मृत्यू दाखला',
    formTitleEn: 'Death Certificate Application Form',
    formTitleMr: 'मृत्यू दाखल्यासाठी अर्ज',
    instructionsEn:
      'Attach the medical death certificate, the deceased’s Aadhaar/identity proof, and the required application form.',
    instructionsMr:
      'वैद्यकीय मृत्यू प्रमाणपत्र, मृत व्यक्तीचा आधार कार्ड/ओळखपत्र आणि आवश्यक अर्ज फॉर्म सोबत जोडा.',
    requiredDocs: [
      { id: 'medical', en: 'Hospital death certificate / Doctor’s certificate', mr: 'हॉस्पिटलचे मृत्यू प्रमाणपत्र / डॉक्टरचे सर्टिफिकेट' },
      { id: 'aadhaar', en: 'Deceased Aadhaar Card', mr: 'मृत व्यक्तीचा आधार कार्ड' },
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'relativeId', en: 'Relative’s identity proof', mr: 'नातेवाईकाचे ओळखपत्र' },
    ],
  },
  {
    id: 'domicile',
    docTypeEn: 'Domicile Certificate',
    docTypeMr: 'निवासी प्रमाणपत्र',
    formTitleEn: 'Domicile Certificate Application Form',
    formTitleMr: 'निवासी प्रमाणपत्रासाठी अर्ज',
    instructionsEn:
      'Provide residence proof for 15 years and the required supporting documents along with the downloaded application form.',
    instructionsMr:
      '15 वर्षे वास्तव्याचा पुरावा आणि इतर आवश्यक कागदपत्रे, डाऊनलोड केलेल्या अर्जासह जोडा.',
    requiredDocs: [
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { id: 'school', en: 'School leaving certificate', mr: 'शाळा सोडल्याचा दाखला' },
      { id: 'yearsProof', en: 'Proof of residence for 15 years', mr: '15 वर्षे वास्तव्याचा पुरावा' },
      { id: 'birth', en: 'Birth certificate', mr: 'जन्म दाखला' },
      { id: 'photo', en: 'Passport size photo', mr: 'फोटो' },
    ],
  },
  {
    id: 'eightA',
    docTypeEn: '8A (Property/Family Record)',
    docTypeMr: '8A (कुटुंब नोंद / मालमत्ता संबंधित)',
    formTitleEn: '8A Application Form',
    formTitleMr: '8A साठी अर्ज',
    instructionsEn:
      'Attach the required property and family record documents as per the checklist.',
    instructionsMr:
      'यादीप्रमाणे मालमत्ता व कुटुंब नोंदी संबंधित कागदपत्रे जोडा.',
    requiredDocs: [
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'sevenTwelve', en: '7/12 Extract', mr: '7/12 उतारा' },
      { id: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { id: 'ration', en: 'Ration Card / Family record', mr: 'रेशन कार्ड' },
      { id: 'propertyDocs', en: 'Property-related documents', mr: 'मालमत्ता संबंधित कागदपत्रे' },
    ],
  },
  {
    id: 'building',
    docTypeEn: 'Building Permission',
    docTypeMr: 'बांधकाम परवाना',
    formTitleEn: 'Building Permission Application Form',
    formTitleMr: 'बांधकाम परवान्यासाठी अर्ज',
    instructionsEn:
      'Provide building plan, tax receipt, ownership proof and NOC if required.',
    instructionsMr:
      'बांधकामाचा नकाशा, कर पावती, मालकी हक्काचा पुरावा आणि आवश्यक असल्यास NOC जोडा.',
    requiredDocs: [
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'sevenTwelve', en: '7/12 Extract / Ownership proof', mr: '7/12 उतारा / मालकी हक्काचा पुरावा' },
      { id: 'plan', en: 'Building plan (Map)', mr: 'नकाशा (Building Plan)' },
      { id: 'aadhaar', en: 'Aadhaar Card', mr: 'आधार कार्ड' },
      { id: 'tax', en: 'Tax receipt (Property tax)', mr: 'कर पावती' },
      { id: 'noc', en: 'NOC (if required)', mr: 'NOC if required' },
    ],
  },
  {
    id: 'marriage',
    docTypeEn: 'Marriage Certificate',
    docTypeMr: 'विवाह नोंदणी प्रमाणपत्र',
    formTitleEn: 'Marriage Certificate Application Form',
    formTitleMr: 'विवाह नोंदणी प्रमाणपत्रासाठी अर्ज',
    instructionsEn:
      'Attach Aadhaar/identity proofs, photos, invitation letter, witness identity proof, and age/birth proof as required.',
    instructionsMr:
      'वधू-वरांचे आधार/ओळखपत्र, फोटो, लग्नाचे निमंत्रण पत्र, साक्षीदारांचे ओळखपत्र आणि वय/जन्माचा पुरावा जोडा.',
    requiredDocs: [
      { id: 'applicationForm', en: 'Application Form (Downloaded)', mr: 'अर्ज फॉर्म' },
      { id: 'coupleAadhaar', en: 'Bride & Groom Aadhaar cards', mr: 'वधू-वरांचे आधार कार्ड' },
      { id: 'couplePhoto', en: 'Bride & Groom Photos', mr: 'वधू-वरांचे फोटो' },
      { id: 'weddingPhotos', en: 'Wedding photos', mr: 'विवाहाचे फोटो' },
      { id: 'invitation', en: 'Wedding invitation letter', mr: 'लग्नाचे निमंत्रण पत्र' },
      { id: 'witness', en: 'Witness identity proof', mr: 'साक्षीदारांचे ओळखपत्र' },
      { id: 'ageProof', en: 'Birth certificate / age proof', mr: 'जन्म दाखला / वयाचा पुरावा' },
    ],
  },
]

const STATUSES = ['Pending', 'Under Verification', 'Verified', 'Processing', 'Completed']

const LANG = {
  en: {
    home: 'Home',
    services: 'Services',
    about: 'About',
    track: 'Track Application',
    chatbot: 'Chatbot',
    login: 'Login',
    register: 'Register',
    applyNow: 'Apply Now',
    trackStatus: 'Track Status',
    applyForDoc: 'Apply for Document',
    downloadDocs: 'Download Documents',
    openChatbot: 'Open Chatbot',
    welcome: 'Welcome',
    totalApplications: 'Total Applications',
    pending: 'Pending',
    verified: 'Verified',
    completed: 'Completed',
    userDashboard: 'User Dashboard',
    selectDocument: 'Step 1: Select Document',
    formPreview: 'Step 2: Application Form',
    uploadDocs: 'Step 3: Upload Required Documents',
    submit: 'Step 4: Submit Application',
    next: 'Next',
    back: 'Back',
    submitApplication: 'Submit',
    mandatoryMsg:
      'Download and fill this application form. It is mandatory to submit the filled form at Gram Panchayat office.',
    noteMsg:
      'Please carry the printed and filled application form during verification at Gram Panchayat.',
    downloadForm: 'Download Application Form',
    viewForm: 'View Form',
    requiredDocs: 'Required Document Name',
    uploadFile: 'Upload File',
    formTitle: 'Form Preview',
    smallInstructions: 'Small instructions',
    searchToken: 'Search',
    tokenId: 'Token ID',
    status: 'Status',
    upload: 'Upload',
    replace: 'Replace',
    delete: 'Delete',
    compare: 'Compare Online & Offline Documents',
    approve: 'Approve',
    reject: 'Reject',
    resubmit: 'Resubmit',
    generate: 'Generate Token',
    updateStatus: 'Update Status',
    scannedCopy: 'Upload Scanned Copy',
    manageForms: 'Manage Application Forms',
    chatbotManagement: 'Chatbot Management',
    logout: 'Logout',
    adminPanel: 'Admin Panel',
    adminLogin: 'Admin Login',
    userLogin: 'User Login',
    forgotPassword: 'Forgot Password',
    resetPassword: 'Reset Password',
    sendOtp: 'Send OTP',
    otpSent: 'OTP sent successfully.',
    otpPlaceholder: 'Enter OTP',
    newPassword: 'New Password',
    confirmNewPassword: 'Confirm New Password',
    updatePassword: 'Update Password',
    enterEmailFirst: 'Please enter email or mobile first.',
    enterOtp: 'Please enter OTP.',
    fillAllFields: 'Please fill all fields.',
    passwordUpdated: 'Password updated successfully. Please login.',
    accountNotFound: 'Account not found in local records.',
    invalidOtp: 'Invalid OTP. Please try again.',
    emailOrMobile: 'Email or Mobile',
    password: 'Password',
    fullName: 'Full Name',
    mobileNumber: 'Mobile Number',
    address: 'Address',
    confirmPassword: 'Confirm Password',
    strongPassword: 'Strong password validation',
    min8: 'Minimum 8 characters',
    oneUpper: 'One uppercase letter',
    oneLower: 'One lowercase letter',
    oneNumber: 'One number',
    oneSpecial: 'One special character',
    passwordMismatch: 'Passwords do not match.',
    successfullyApplied: 'Successfully applied for document.',
    visitOffice: 'Now visit Gram Panchayat office once for verification.',
    bringOriginals:
      'Bring the downloaded and filled application form along with original documents.',
    noRequests: 'No requests found.',
    invalidCredentials: 'Invalid credentials.',
    formDownloaded: 'Form downloaded. Please continue to upload documents.',
    selectDocFirst: 'Please select a document first.',
    uploadAll: 'Please upload all required documents before submitting.',
    tokenNotFound: 'Token not found.',
    readyCollect: 'Your document is ready. Please collect it from Gram Panchayat office.',
    emergencyDownload: 'Download scanned copy for emergency use.',
    open: 'Open',
    close: 'Close',
    sendToUser: 'Send token to user',
  },
  mr: {
    home: 'मुख्यपृष्ठ',
    services: 'सेवा',
    track: 'अर्ज ट्रॅक करा',
    chatbot: 'चॅटबॉट',
    login: 'लॉगिन',
    register: 'नोंदणी',
    applyNow: 'अर्ज करा',
    trackStatus: 'स्टेटस पहा',
    applyForDoc: 'डॉक्युमेंटसाठी अर्ज',
    downloadDocs: 'डॉक्युमेंट डाउनलोड',
    openChatbot: 'चॅटबॉट उघडा',
    welcome: 'स्वागत',
    totalApplications: 'एकूण अर्ज',
    pending: 'प्रलंबित',
    verified: 'पडताळलेले',
    completed: 'पूर्ण',
    userDashboard: 'वापरकर्ता डॅशबोर्ड',
    selectDocument: 'Step 1: डॉक्युमेंट निवडा',
    formPreview: 'Step 2: अर्ज फॉर्म',
    uploadDocs: 'Step 3: आवश्यक कागदपत्रे अपलोड करा',
    submit: 'Step 4: अर्ज सबमिट',
    next: 'पुढे',
    back: 'मागे',
    submitApplication: 'सबमिट',
    mandatoryMsg:
      'हा अर्ज फॉर्म डाऊनलोड करून भरून घ्या. ग्रामपंचायत कार्यालयात भरलेला फॉर्म सादर करणे आवश्यक आहे.',
    noteMsg:
      'पडताळणीवेळी मुद्रित व भरलेला अर्ज फॉर्म घेऊन या.',
    downloadForm: 'अर्ज फॉर्म डाउनलोड करा',
    viewForm: 'फॉर्म पाहा',
    requiredDocs: 'आवश्यक कागदपत्राचे नाव',
    uploadFile: 'अपलोड फाईल',
    formTitle: 'फॉर्म पूर्वावलोकन',
    smallInstructions: 'लहान सूचना',
    searchToken: 'शोधा',
    tokenId: 'टोकन आयडी',
    status: 'स्थिती',
    upload: 'अपलोड',
    replace: 'मूळ बदला',
    delete: 'डिलीट',
    compare: 'ऑनलाइन आणि ऑफलाइन कागदपत्रांची तुलना',
    approve: 'मान्य',
    reject: 'नाकार',
    resubmit: 'पुन्हा सादर',
    generate: 'टोकन जनरेट',
    updateStatus: 'स्टेटस अपडेट',
    scannedCopy: 'स्कॅन कॉपी अपलोड',
    manageForms: 'अर्ज फॉर्म व्यवस्थापन',
    chatbotManagement: 'चॅटबॉट व्यवस्थापन',
    logout: 'लॉगआउट',
    adminPanel: 'अॅडमिन पॅनेल',
    adminLogin: 'अॅडमिन लॉगिन',
    userLogin: 'वापरकर्ता लॉगिन',
    forgotPassword: 'पासवर्ड विसरलात?',
    resetPassword: 'पासवर्ड रीसेट',
    sendOtp: 'OTP पाठवा',
    otpSent: 'OTP यशस्वीरित्या पाठवला.',
    otpPlaceholder: 'OTP टाका',
    newPassword: 'नवीन पासवर्ड',
    confirmNewPassword: 'नवीन पासवर्ड पुष्टी',
    updatePassword: 'पासवर्ड अपडेट करा',
    enterEmailFirst: 'कृपया प्रथम ईमेल किंवा मोबाईल टाका.',
    enterOtp: 'कृपया OTP टाका.',
    fillAllFields: 'कृपया सर्व फील्ड भरा.',
    passwordUpdated: 'पासवर्ड यशस्वीरित्या अपडेट झाला. कृपया लॉगिन करा.',
    accountNotFound: 'लोकल रेकॉर्डमध्ये खाते सापडले नाही.',
    invalidOtp: 'चुकीचा OTP. कृपया पुन्हा प्रयत्न करा.',
    emailOrMobile: 'ईमेल किंवा मोबाईल',
    password: 'पासवर्ड',
    fullName: 'पूर्ण नाव',
    mobileNumber: 'मोबाईल नंबर',
    address: 'पत्ता',
    confirmPassword: 'पासवर्ड पुष्टी',
    strongPassword: 'स्ट्राँग पासवर्ड व्हॅलिडेशन',
    min8: 'किमान 8 वर्ण',
    oneUpper: 'एक मोठे अक्षर',
    oneLower: 'एक छोटे अक्षर',
    oneNumber: 'एक संख्या',
    oneSpecial: 'एक विशेष चिन्ह',
    passwordMismatch: 'पासवर्ड जुळत नाहीत.',
    successfullyApplied: 'डॉक्युमेंटसाठी यशस्वीरीत्या अर्ज केला.',
    visitOffice: 'पडताळणीसाठी एकदा ग्रामपंचायत कार्यालयाला भेट द्या.',
    bringOriginals:
      'डाउनलोड केलेला व भरलेला अर्ज फॉर्म तसेच मूळ कागदपत्रे घेऊन या.',
    noRequests: 'अर्ज सापडले नाहीत.',
    invalidCredentials: 'अवैध लॉगिन माहिती.',
    formDownloaded: 'फॉर्म डाउनलोड झाला. आता कागदपत्रे अपलोड करा.',
    selectDocFirst: 'कृपया प्रथम डॉक्युमेंट निवडा.',
    uploadAll: 'सबमिट करण्यापूर्वी सर्व आवश्यक कागदपत्रे अपलोड करा.',
    tokenNotFound: 'टोकन सापडले नाही.',
    readyCollect: 'तुमचा डॉक्युमेंट तयार आहे. ग्रामपंचायत कार्यालयातून जमा करा.',
    emergencyDownload: 'तातडीसाठी स्कॅन केलेली कॉपी डाउनलोड करा.',
    open: 'उघडा',
    close: 'बंद',
    sendToUser: 'वापरकर्त्यास टोकन पाठवा',
  },
}

const DEFAULT_FAQ = [
  {
    id: 'faq-1',
    qEn: 'How to apply?',
    aEn:
      'Go to “Apply for Document”, select your document type, download the application form, fill it, upload required files, and submit.',
    qMr: 'अर्ज कसा करायचा?',
    aMr:
      '“डॉक्युमेंटसाठी अर्ज” ला जा, डॉक्युमेंट निवडा, अर्ज फॉर्म डाउनलोड करून भरून घ्या, आवश्यक फाईल्स अपलोड करा आणि सबमिट करा.',
  },
  {
    id: 'faq-2',
    qEn: 'Which documents are required?',
    aEn:
      'Required documents depend on the selected document type. The checklist appears automatically in Step 3 after you download the form.',
    qMr: 'कोणती कागदपत्रे लागतात?',
    aMr:
      'निवडलेल्या डॉक्युमेंटनुसार आवश्यक कागदपत्रे बदलतात. फॉर्म डाउनलोड केल्यानंतर ती यादी Step 3 मध्ये दिसते.',
  },
  {
    id: 'faq-3',
    qEn: 'How to track my application?',
    aEn:
      'After verification and token generation, use the “Track Application” page and enter your Token ID to see status and scanned copy (when completed).',
    qMr: 'अर्ज ट्रॅक कसा करायचा?',
    aMr:
      'पडताळणीनंतर टोकन मिळाल्यावर “अर्ज ट्रॅक करा” पेजवर जा आणि टोकन आयडी टाका. स्टेटस आणि पूर्ण झाल्यावर स्कॅन कॉपी दिसेल.',
  },
]

function safeJsonParse(value, fallback) {
  try {
    const parsed = JSON.parse(value)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function readStorage(key, fallback) {
  if (typeof window === 'undefined') return fallback
  return safeJsonParse(window.localStorage.getItem(key), fallback)
}

function writeStorage(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value))
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

function prettyDate(value) {
  try {
    return new Date(value).toLocaleDateString()
  } catch {
    return '-'
  }
}

function Modal({ open, title, children, onClose }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-slate-900/40"
        onClick={onClose}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onClose()}
      />
      <div className="relative mx-auto mt-16 w-[95%] max-w-3xl rounded-2xl bg-white shadow-lg ring-1 ring-slate-900/5">
        <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-slate-900">{title}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
        <div className="max-h-[70vh] overflow-auto px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

function RequireRole({ session, allowed, children }) {
  const role = session?.role
  const authToken = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE.authToken) : null
  if (!authToken || !role) return <Navigate to="/login" replace />
  if (!allowed.includes(role)) return <Navigate to="/" replace />
  return children
}

function Stepper({ step, steps }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      {steps.map((s, idx) => {
        const n = idx + 1
        const active = n === step
        const done = n < step
        return (
          <div key={s.id} className="flex items-center gap-3">
            <div
              className={[
                'flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold',
                done ? 'bg-green-600 text-white' : active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600',
              ].join(' ')}
            >
              {done ? <CheckCircle2 className="h-4 w-4" /> : n}
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-semibold text-slate-900">{s.label}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function AppShell({
  lang,
  setLang,
  session,
  onLogout,
  children,
}) {
  const { pathname } = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const isAdmin = session?.role === 'admin'
  const isHome = pathname === '/'
  const isDarkHeader = true

  // Close menu on navigation
  useEffect(() => {
    setIsMenuOpen(false)
  }, [pathname])

  return (
    <div className="min-h-screen bg-portal-canvas flex flex-col">
      <header
        className={[
          'sticky top-0 z-50 border-b shadow-sm backdrop-blur-md',
          isHome ? 'border-white/10 bg-black' : isDarkHeader ? 'border-white/10 bg-[#2c3e50]' : 'border-orange-200/40 bg-white/92',
        ].join(' ')}
      >
        <div
          className={[
            'h-1 w-full',
            isHome ? 'bg-white/20' : isDarkHeader ? 'bg-white/10' : 'bg-gradient-to-r from-orange-500 via-amber-50 to-green-700',
          ].join(' ')}
          aria-hidden="true"
        />
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 rounded-2xl overflow-hidden shadow-sm ring-1 ring-orange-500/30 group-hover:scale-105 transition-transform bg-white">
              <img src="/logo.jpeg" alt="Logo" className="h-full w-full object-cover" />
            </div>
            <div className="leading-tight">
              <div className={['text-sm font-bold sm:text-base', isDarkHeader ? 'text-white' : 'text-slate-900'].join(' ')}>
                E-Gram Panchayat
              </div>
              <div className={['text-[10px] sm:text-xs', isDarkHeader ? 'text-white/80' : 'text-slate-600'].join(' ')}>
                {lang === 'mr' ? 'ऑनलाइन नागरिक सेवा' : 'Online Citizen Service'}
              </div>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink to="/" active={pathname === '/'} label="home" lang={lang} dark={isDarkHeader} />
            <NavLink to="/about" active={pathname === '/about'} label="about" lang={lang} dark={isDarkHeader} />
            <NavLink to="/services" active={pathname === '/services'} label="services" lang={lang} dark={isDarkHeader} />
            <NavLink to="/track" active={pathname === '/track'} label="track" lang={lang} dark={isDarkHeader} />
            <NavLink to="/chatbot" active={pathname === '/chatbot'} label="chatbot" lang={lang} dark={isDarkHeader} />
          </nav>

          <div className="flex items-center gap-4">
            {/* Desktop Actions */}
            <div className="hidden items-center gap-3 lg:flex">
              <div className="flex bg-white/5 rounded-xl p-1 ring-1 ring-white/10">
                <button
                  type="button"
                  className={['px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all', lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/60 hover:text-white'].join(' ')}
                  onClick={() => setLang('en')}
                >
                  EN
                </button>
                <button
                  type="button"
                  className={['px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all', lang === 'mr' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/60 hover:text-white'].join(' ')}
                  onClick={() => setLang('mr')}
                >
                  मराठी
                </button>
              </div>

              {session ? (
                <div className="flex items-center gap-3">
                  <Link
                    to={isAdmin ? '/admin/dashboard' : '/user/dashboard'}
                    className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-orange-600/20 hover:bg-orange-500 transition-all"
                  >
                    {lang === 'mr' ? 'डॅशबोर्ड' : 'Dashboard'}
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="rounded-xl bg-white/5 px-4 py-2 text-xs font-bold text-white/90 ring-1 ring-white/10 hover:bg-white/10 transition-all"
                  >
                    {lang === 'mr' ? 'बाहेर पडा' : 'Logout'}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <Link to="/login" className="text-xs font-bold text-white/90 hover:text-white">
                    {lang === 'mr' ? 'लॉगिन' : 'Login'}
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#2c3e50] shadow-sm hover:bg-orange-50 transition-all"
                  >
                    {lang === 'mr' ? 'नोंदणी' : 'Register'}
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              className="lg:hidden flex items-center justify-center h-10 w-10 rounded-xl bg-white/5 text-white ring-1 ring-white/10"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 w-full bg-[#2c3e50] border-t border-white/5 shadow-2xl p-6 animate-in slide-in-from-top-4 duration-200">
            <nav className="flex flex-col gap-4">
              <NavLink to="/" active={pathname === '/'} label="home" lang={lang} dark={true} />
              <NavLink to="/about" active={pathname === '/about'} label="about" lang={lang} dark={true} />
              <NavLink to="/services" active={pathname === '/services'} label="services" lang={lang} dark={true} />
              <NavLink to="/track" active={pathname === '/track'} label="track" lang={lang} dark={true} />
              <NavLink to="/chatbot" active={pathname === '/chatbot'} label="chatbot" lang={lang} dark={true} />
              
              <hr className="border-white/5 my-2" />
              
              <div className="flex items-center justify-between">
                <div className="flex bg-white/5 rounded-xl p-1 ring-1 ring-white/10">
                  <button
                    type="button"
                    className={['px-4 py-2 text-xs font-bold rounded-lg transition-all', lang === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/60'].join(' ')}
                    onClick={() => setLang('en')}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    className={['px-4 py-2 text-xs font-bold rounded-lg transition-all', lang === 'mr' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/60'].join(' ')}
                    onClick={() => setLang('mr')}
                  >
                    मराठी
                  </button>
                </div>
              </div>

              {session ? (
                <div className="flex flex-col gap-3 mt-4">
                  <Link
                    to={isAdmin ? '/admin/dashboard' : '/user/dashboard'}
                    className="flex h-12 items-center justify-center rounded-2xl bg-orange-600 text-sm font-bold text-white shadow-lg shadow-orange-600/20"
                  >
                    {lang === 'mr' ? 'माझा डॅशबोर्ड' : 'My Dashboard'}
                  </Link>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex h-12 items-center justify-center rounded-2xl bg-white/5 text-sm font-bold text-white ring-1 ring-white/10"
                  >
                    {lang === 'mr' ? 'बाहेर पडा' : 'Logout'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 mt-4">
                  <Link
                    to="/login"
                    className="flex h-12 items-center justify-center rounded-2xl bg-white/5 text-sm font-bold text-white ring-1 ring-white/10"
                  >
                    {lang === 'mr' ? 'लॉगिन' : 'Login'}
                  </Link>
                  <Link
                    to="/register"
                    className="flex h-12 items-center justify-center rounded-2xl bg-white text-sm font-bold text-[#2c3e50]"
                  >
                    {lang === 'mr' ? 'नोंदणी' : 'Register'}
                  </Link>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {isHome ? (
        <footer className="border-t border-white/10 bg-[#1a1a1a] text-white">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <div className="text-sm font-bold text-white">{lang === 'mr' ? 'संपर्क माहिती' : 'Contact Information'}</div>
                <div className={`mt-2 text-sm text-white/85 ${lang === 'mr' ? 'marathi-text' : ''}`}>
                  {lang === 'mr' ? 'ग्रामपंचायत कार्यालय काळमवाडी' : 'Grampanchayat office Kalamwadi'}
                </div>
                <div className="mt-2 text-sm text-white/85">
                  {lang === 'mr' ? 'फोन: ' : 'Phone: '}
                  <span className="font-semibold text-white">(02342) 258500</span>
                </div>
                <div className="mt-2 text-sm text-white/85">
                  {lang === 'mr' ? 'ईमेल: ' : 'Email: '}
                  <a href="mailto:vpkalamwadi@gamil.com" className="font-semibold text-white hover:underline">
                    vpkalamwadi@gamil.com
                  </a>
                </div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">{lang === 'mr' ? 'Quick Links' : 'Quick Links'}</div>
                <div className="mt-3 flex flex-col gap-2 text-sm">
                  <FooterLink to="/services" label={lang === 'mr' ? 'सेवा' : 'Services'} />
                  <FooterLink to="/track" label={lang === 'mr' ? 'ट्रॅकिंग' : 'Track Application'} />
                  <FooterLink to="/chatbot" label={lang === 'mr' ? 'चॅटबॉट' : 'Chatbot'} />
                </div>
              </div>
              <div>
                <div className="text-sm font-bold text-white">{lang === 'mr' ? 'नागरिकांसाठी सूचना' : 'Citizen Note'}</div>
                <div className="mt-3 rounded-2xl bg-white/5 p-4 text-sm text-white/85 ring-1 ring-white/10 shadow-sm">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 text-orange-300" />
                    <div>
                      {lang === 'mr'
                        ? 'ऑनलाइन अर्ज पूर्ण केल्यानंतर पडताळणीसाठी कार्यालयाला भेट द्या.'
                        : 'After online submission, visit the office for verification.'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-8 border-t border-white/10 pt-6 text-xs text-white/70">
              © {new Date().getFullYear()} E-Gram Panchayat Management System
            </div>
          </div>
        </footer>
      ) : null}
    </div>
  )
}

function NavLink({ to, active, label, lang, dark }) {
  const t = (k) => LANG[lang][k] ?? (lang === 'mr' && k === 'about' ? 'बद्दल' : k)
  const text = t(label)
  const style = dark
    ? active
      ? 'text-white font-semibold'
      : 'text-white/90 font-semibold hover:text-white'
    : active
      ? 'text-blue-700 font-semibold'
      : 'text-slate-700 font-semibold hover:text-slate-900'
  return (
    <Link to={to} className={style}>
      {text}
    </Link>
  )
}

function FooterLink({ to, label }) {
  return (
    <Link to={to} className="text-white/85 hover:text-white">
      {label}
    </Link>
  )
}

function HomePage({ lang }) {
  return (
    <div
      className="relative w-full min-h-[90vh] bg-no-repeat bg-center"
      style={{
        backgroundImage: 'url("/Grampanchayat.jpeg")',
        backgroundSize: 'cover',
      }}
    >
      {/* Home page content removed as requested */}
    </div>
  )
}


function ServicesPage({ lang }) {
  const cards = [
    {
      icon: <ShieldCheck className="h-6 w-6" />,
      en: 'Online Application',
      mr: 'ऑनलाइन अर्ज',
      descEn: 'Select document type and fill details step-by-step.',
      descMr: 'डॉक्युमेंट प्रकार निवडा आणि स्टेप-बाय-स्टेप भरा.',
      gradient: 'from-orange-500 to-amber-500',
      light: 'bg-orange-50 text-orange-600',
    },
    {
      icon: <Upload className="h-6 w-6" />,
      en: 'Document Upload',
      mr: 'दस्तऐवज अपलोड',
      descEn: 'Upload required files in a clean table layout.',
      descMr: 'साफ टेबल फॉरमॅटमध्ये आवश्यक फाईल्स अपलोड करा.',
      gradient: 'from-blue-500 to-indigo-500',
      light: 'bg-blue-50 text-blue-600',
    },
    {
      icon: <Search className="h-6 w-6" />,
      en: 'Token Tracking',
      mr: 'टोकन ट्रॅकिंग',
      descEn: 'Track application status and download scanned copy.',
      descMr: 'अर्जाची स्थिती पहा आणि स्कॅन कॉपी डाउनलोड करा.',
      gradient: 'from-green-500 to-emerald-500',
      light: 'bg-green-50 text-green-600',
    },
    {
      icon: <Bot className="h-6 w-6" />,
      en: 'AI Chatbot Guidance',
      mr: 'AI चॅटबॉट मार्गदर्शन',
      descEn: 'Get help in Marathi and English.',
      descMr: 'मराठी आणि इंग्रजीत मदत मिळवा.',
      gradient: 'from-purple-500 to-pink-500',
      light: 'bg-purple-50 text-purple-600',
    },
  ]
  return (
    <div className="relative overflow-hidden bg-slate-50/50 min-h-screen">
      {/* Background decorations */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[500px] h-[500px] bg-orange-100/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[400px] h-[400px] bg-blue-100/30 rounded-full blur-3xl pointer-events-none" />

      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-16 text-center">
          <div className="flex justify-center mb-4">
            <span className="px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 text-sm font-bold tracking-wide uppercase">
              {lang === 'mr' ? 'नागरिक सेवा' : 'Our Services'}
            </span>
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
            {lang === 'mr' ? 'ग्रामपंचायत सेवा केंद्र' : 'Digital Service Hub'}
          </h2>
          <p className="mt-6 mx-auto max-w-2xl text-lg text-slate-600 leading-relaxed">
            {lang === 'mr'
              ? 'ग्रामपंचायतीच्या सर्व सेवा आता तुमच्या बोटांच्या टोकावर. पारदर्शक, जलद आणि सोपी पद्धत.'
              : 'Empowering citizens with modern, high-speed digital infrastructure for all Village Panchayat services.'}
          </p>
        </div>

        <div className="grid gap-8 grid-cols-1 md:grid-cols-2">
          {cards.map((c, idx) => (
            <div 
              key={c.en} 
              className="group relative rounded-3xl bg-white p-10 shadow-xl shadow-slate-200/50 ring-1 ring-slate-200/60 hover:ring-orange-500/30 transition-all duration-500 hover:shadow-2xl hover:shadow-orange-500/10"
            >
              <div className="relative z-10">
                <div className="flex items-start gap-6">
                  <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl shadow-lg ${c.light} group-hover:scale-110 transition-transform duration-500`}>
                    {c.icon}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 group-hover:text-orange-600 transition-colors duration-300">
                      {lang === 'mr' ? c.mr : c.en}
                    </h3>
                    <p className="mt-4 text-lg leading-relaxed text-slate-600 font-medium">
                      {lang === 'mr' ? c.descMr : c.descEn}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-20 relative overflow-hidden rounded-[40px] bg-slate-900 p-1 md:p-1.5 shadow-2xl">
          <div className="bg-slate-900 rounded-[38px] p-8 md:p-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-orange-500/10 to-transparent" />
            <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xl shadow-orange-500/20">
                <Info className="h-10 w-10" />
              </div>
              <div>
                <div className="text-2xl font-black text-white">
                  {lang === 'mr' ? 'महत्वाचा नियम' : 'Important Note for Citizens'}
                </div>
                <div className="mt-3 text-lg text-slate-300 leading-relaxed font-medium">
                  {lang === 'mr'
                    ? 'ऑनलाइन अर्ज सबमिट केल्यानंतर, पडताळणी प्रक्रियेसाठी संबंधित मूळ कागदपत्रे आणि डाऊनलोड केलेला अर्ज घेऊन ग्रामपंचायत कार्यालयात जाणे आवश्यक आहे.'
                    : 'After submitting your application online, please visit the Gram Panchayat office with your original documents and the downloaded form for final verification.'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function RegisterPage({ lang }) {
  const t = (k) => LANG[lang][k] ?? k
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [attempted, setAttempted] = useState(false)

  const validations = useMemo(() => {
    const p = password
    const checks = {
      min8: p.length >= 8,
      upper: /[A-Z]/.test(p),
      lower: /[a-z]/.test(p),
      number: /[0-9]/.test(p),
      special: /[^A-Za-z0-9]/.test(p),
    }
    return checks
  }, [password])

  const allValid = Object.values(validations).every(Boolean)
  const mismatch = confirm.length > 0 && confirm !== password
  const canSubmit =
    fullName.trim().length > 1 &&
    email.includes('@') &&
    mobile.trim().length >= 10 &&
    address.trim().length > 4 &&
    allValid &&
    !mismatch

  const onSubmit = async (e) => {
    e.preventDefault()
    setAttempted(true)
    if (!canSubmit) {
      toast.error(lang === 'mr' ? 'कृपया फॉर्म योग्यरित्या भरा.' : 'Please fill the form correctly.')
      return
    }

    try {
      await registerUser({
        fullName,
        email,
        mobile,
        address,
        password,
      })
      toast.success(lang === 'mr' ? 'नोंदणी यशस्वी.' : 'Registration successful.')
      navigate('/login', { replace: true })
    } catch (err) {
      const msg = err?.message || (lang === 'mr' ? 'नोंदणी अयशस्वी.' : 'Registration failed.')
      toast.error(msg)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-green-700 text-white shadow-sm ring-1 ring-orange-400/25">
              <User className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'नवीन नोंदणी' : 'Create Account'}</div>
              <div className="mt-1 text-sm text-slate-600">
                {lang === 'mr' ? 'डिजिटल ग्रामपंचायत सेवेचा लाभ घ्या.' : 'Access Gram Panchayat digital services.'}
              </div>
            </div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <Field label={t('fullName')} icon={<User className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === 'mr' ? 'आपले नाव' : 'Your name'}
              />
            </Field>
            <Field label="Email" icon={<Mail className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </Field>
            <Field label={t('mobileNumber')} icon={<Phone className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder={lang === 'mr' ? '10 अंकी मोबाईल' : '10-digit mobile'}
              />
            </Field>
            <Field label={t('address')} icon={<Info className="h-4 w-4 text-slate-400" />}>
              <textarea
                className="input min-h-[92px]"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={lang === 'mr' ? 'आपला पत्ता' : 'Your address'}
              />
            </Field>
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-blue-700" />
                <div className="text-sm font-semibold text-slate-900">{t('strongPassword')}</div>
              </div>
              <PasswordChecklist password={password} lang={lang} attempted={attempted} />
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label={lang === 'mr' ? 'पासवर्ड' : 'Password'} icon={<Lock className="h-4 w-4 text-slate-400" />}>
                  <input
                    className="input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={lang === 'mr' ? 'पासवर्ड' : 'Password'}
                  />
                </Field>
                <Field label={t('confirmPassword')} icon={<Lock className="h-4 w-4 text-slate-400" />}>
                  <input
                    className="input"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder={lang === 'mr' ? 'पासवर्ड पुन्हा' : 'Confirm password'}
                  />
                </Field>
              </div>
              {attempted && mismatch ? (
                <div className="mt-2 text-sm font-medium text-red-600">{t('passwordMismatch')}</div>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className={[
                'w-full rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-sm',
                canSubmit ? 'bg-blue-600 hover:bg-blue-700' : 'cursor-not-allowed bg-blue-300',
              ].join(' ')}
            >
              {lang === 'mr' ? 'नोंदणी करा' : 'Register'}
            </button>

            <div className="text-center text-sm text-slate-600">
              {lang === 'mr' ? 'आधीपासून खाते आहे? ' : 'Already have an account? '}
              <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                {lang === 'mr' ? 'लॉगिन करा' : 'Login'}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function PasswordChecklist({ password, lang, attempted }) {
  const ok = {
    min8: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  }
  const t = (k) => LANG[lang][k] ?? k
  const row = (labelKey, value) => (
    <div className="flex items-center justify-between text-sm">
      <div className="text-slate-700">{t(labelKey)}</div>
      <div className={value ? 'text-green-700' : 'text-red-500'}>
        {value ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
      </div>
    </div>
  )

  return (
    <div className="mt-3 space-y-2">
      {row('min8', ok.min8)}
      {row('oneUpper', ok.upper)}
      {row('oneLower', ok.lower)}
      {row('oneNumber', ok.number)}
      {row('oneSpecial', ok.special)}
      {!attempted && !password ? null : !Object.values(ok).every(Boolean) ? (
        <div className="text-xs text-slate-500">
          {lang === 'mr' ? 'कृपया सर्व अटी पूर्ण करा.' : 'Please satisfy all password rules.'}
        </div>
      ) : null}
    </div>
  )
}

function Field({ label, icon, children }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
        {icon}
        <span>{label}</span>
      </div>
      {children}
    </label>
  )
}

function LoginPage({ lang, onLogin }) {
  const t = (k) => LANG[lang][k] ?? k
  const navigate = useNavigate()
  const [mode, setMode] = useState('user') // user/admin
  const [emailOrMobile, setEmailOrMobile] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')

  const decodeJwt = (token) => {
    try {
      const payload = token.split('.')[1]
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
      const json = atob(base64)
      return JSON.parse(json)
    } catch {
      return null
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setErr('')

    if (mode === 'admin') {
      try {
        const { token } = await loginAdmin({ emailOrUsername: emailOrMobile, password })
        const payload = decodeJwt(token) || {}
        const nextSession = { role: 'admin', adminName: payload.adminName || 'Gram Panchayat Admin' }
        onLogin?.({ session: nextSession, token })
        toast.success(lang === 'mr' ? 'अॅडमिन लॉगिन यशस्वी.' : 'Admin login successful.')
        navigate('/admin/dashboard', { replace: true })
      } catch (error) {
        const msg = error?.message || t('invalidCredentials')
        setErr(msg)
        toast.error(msg)
      }
      return
    }

    try {
      const { token } = await loginUser({ emailOrMobile, password })
      const payload = decodeJwt(token) || {}
      const nextSession = { role: 'user', userId: payload.userId, userName: payload.userName }
      onLogin?.({ session: nextSession, token })
      toast.success(lang === 'mr' ? 'लॉगिन यशस्वी.' : 'Login successful.')
      navigate('/user/dashboard', { replace: true })
    } catch (error) {
      const msg = error?.message || t('invalidCredentials')
      setErr(msg)
      toast.error(msg)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-green-700 text-white shadow-sm ring-1 ring-orange-400/25">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'लॉगिन' : 'Login'}</div>
              <div className="mt-1 text-sm text-slate-600">
                {lang === 'mr' ? 'वापरकर्ता किंवा अॅडमिन म्हणून लॉगिन करा.' : 'Login as a user or admin.'}
              </div>
            </div>
          </div>

          <div className="mt-5 flex gap-3 rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
            <button
              type="button"
              onClick={() => setMode('user')}
              className={[
                'flex-1 rounded-xl px-3 py-2 text-sm font-semibold',
                mode === 'user' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:bg-white/70',
              ].join(' ')}
            >
              {lang === 'mr' ? 'वापरकर्ता' : 'User'}
            </button>
            <button
              type="button"
              onClick={() => setMode('admin')}
              className={[
                'flex-1 rounded-xl px-3 py-2 text-sm font-semibold',
                mode === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:bg-white/70',
              ].join(' ')}
            >
              {lang === 'mr' ? 'अॅडमिन' : 'Admin'}
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <Field label={t('emailOrMobile')} icon={<Mail className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                value={emailOrMobile}
                onChange={(e) => setEmailOrMobile(e.target.value)}
                placeholder={lang === 'mr' ? 'उदा. name@example.com किंवा मोबाईल' : 'Email or mobile'}
              />
            </Field>
            <Field label={t('password')} icon={<Lock className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={lang === 'mr' ? 'पासवर्ड' : 'Password'}
              />
            </Field>
            <button
              type="submit"
              className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              {lang === 'mr' ? 'लॉगिन' : 'Login'}
            </button>
            <div className="flex items-center justify-between gap-4 text-sm">
              <button
                type="button"
                className="text-blue-700 hover:underline"
                onClick={() => navigate('/forgot-password')}
              >
                {t('forgotPassword')}
              </button>
            </div>
            {err ? <div className="text-sm font-medium text-red-600">{err}</div> : null}
            <div className="text-center text-sm text-slate-600">
              {lang === 'mr' ? 'खाते नाही?' : 'No account? '}
              <Link to="/register" className="font-semibold text-blue-700 hover:underline">
                {lang === 'mr' ? 'नोंदणी करा' : 'Register'}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function ForgotPasswordPage({ lang }) {
  const t = (k) => LANG[lang][k] ?? k
  const navigate = useNavigate()
  const [emailOrMobile, setEmailOrMobile] = useState('')
  const [otpInput, setOtpInput] = useState('')
  const [generatedOtp, setGeneratedOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [err, setErr] = useState('')
  const [otpSent, setOtpSent] = useState(false)

  const onSendOtp = async () => {
    setErr('')
    if (!emailOrMobile.trim()) {
      setErr(t('enterEmailFirst'))
      return
    }
    try {
      const data = await requestPasswordResetOtp({ emailOrMobile })
      const otp = String(data?.otp || '')
      setGeneratedOtp(otp)
      setOtpSent(true)
      toast.success(`${t('otpSent')} OTP: ${otp}`)
    } catch (error) {
      const msg = error?.message || t('accountNotFound')
      setErr(msg)
      toast.error(msg)
    }
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setErr('')
    if (!otpInput.trim()) {
      setErr(t('enterOtp'))
      return
    }
    if (!newPassword.trim() || !confirmPassword.trim()) {
      setErr(t('fillAllFields'))
      return
    }
    if (newPassword !== confirmPassword) {
      setErr(t('passwordMismatch'))
      return
    }
    if (otpInput.trim() !== generatedOtp) {
      setErr(t('invalidOtp'))
      return
    }

    try {
      await resetPasswordWithOtp({ emailOrMobile, otp: otpInput.trim(), newPassword })
      toast.success(t('passwordUpdated'))
      navigate('/login', { replace: true })
    } catch (error) {
      const msg = error?.message || t('invalidOtp')
      setErr(msg)
      toast.error(msg)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-green-700 text-white shadow-sm ring-1 ring-orange-400/25">
              <RefreshCcw className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">{t('resetPassword')}</div>
              <div className="mt-1 text-sm text-slate-600">
                {lang === 'mr'
                  ? 'ईमेल/मोबाईल टाका, OTP मिळवा, आणि नवीन पासवर्ड सेट करा.'
                  : 'Enter email/mobile, get OTP, and set a new password.'}
              </div>
            </div>
          </div>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <Field label={t('emailOrMobile')} icon={<Mail className="h-4 w-4 text-slate-400" />}>
              <input
                className="input"
                value={emailOrMobile}
                onChange={(e) => setEmailOrMobile(e.target.value)}
                placeholder={lang === 'mr' ? 'ईमेल किंवा मोबाईल' : 'Email or mobile'}
              />
            </Field>

            <button
              type="button"
              onClick={onSendOtp}
              className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              {t('sendOtp')}
            </button>

            {otpSent ? (
              <>
                <Field label="OTP" icon={<Lock className="h-4 w-4 text-slate-400" />}>
                  <input
                    className="input"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder={t('otpPlaceholder')}
                  />
                </Field>
                <Field label={t('newPassword')} icon={<Lock className="h-4 w-4 text-slate-400" />}>
                  <input
                    className="input"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('newPassword')}
                  />
                </Field>
                <Field label={t('confirmNewPassword')} icon={<Lock className="h-4 w-4 text-slate-400" />}>
                  <input
                    className="input"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('confirmNewPassword')}
                  />
                </Field>
                <button
                  type="submit"
                  className="w-full rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
                >
                  {t('updatePassword')}
                </button>
              </>
            ) : null}

            {err ? <div className="text-sm font-medium text-red-600">{err}</div> : null}
            <div className="text-center text-sm text-slate-600">
              <Link to="/login" className="font-semibold text-blue-700 hover:underline">
                {lang === 'mr' ? 'लॉगिनवर परत जा' : 'Back to login'}
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

function UserDashboard({ lang, session, authToken }) {
  const t = (k) => LANG[lang][k] ?? k
  const [userApps, setUserApps] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const fallback = () => {
      const apps = readStorage(STORAGE.applications, [])
      const localUserApps = apps.filter((a) => a.userId === session?.userId)
      setUserApps(localUserApps)
      setLoading(false)
    }

    if (!authToken) {
      fallback()
      return
    }

    fetchMyApplications(authToken)
      .then((data) => {
        if (cancelled) return
        setUserApps(data?.applications ?? [])
        setLoading(false)
      })
      .catch(() => fallback())

    return () => {
      cancelled = true
    }
  }, [authToken, session?.userId])

  const total = userApps.length
  const pending = userApps.filter((a) => a.status === 'Pending' || a.status === 'Under Verification').length
  const verified = userApps.filter((a) => a.status === 'Verified').length
  const completed = userApps.filter((a) => a.status === 'Completed').length

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="text-sm font-semibold text-blue-700">{lang === 'mr' ? 'नागरिक सेवा' : 'Citizen Portal'}</div>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">{t('userDashboard')}</h2>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
          <div className="text-sm text-slate-600">{t('welcome')},</div>
          <div className="text-lg font-bold text-slate-900">{session?.userName}</div>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t('totalApplications'), value: total, icon: <Users className="h-5 w-5" /> },
          { label: t('pending'), value: pending, icon: <RefreshCcw className="h-5 w-5" /> },
          { label: t('verified'), value: verified, icon: <ShieldCheck className="h-5 w-5" /> },
          { label: t('completed'), value: completed, icon: <CheckCircle2 className="h-5 w-5" /> },
        ].map((c) => (
          <div key={c.label} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-600">{c.label}</div>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-700">{c.icon}</div>
            </div>
            <div className="mt-3 text-2xl font-bold text-slate-900">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm ring-1 ring-slate-200">
          <div className="text-lg font-bold text-slate-900">{lang === 'mr' ? 'झटपट कृती' : 'Quick Actions'}</div>
          <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-2">
            <Link
              to="/user/apply"
              className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <FileUp className="h-4 w-4" />
              {t('applyForDoc')}
            </Link>
            <Link
              to="/track"
              className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Search className="h-4 w-4" />
              {lang === 'mr' ? 'ट्रॅक करा' : 'Track Document'}
            </Link>
            <Link
              to="/chatbot"
              className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Bot className="h-4 w-4" />
              {t('openChatbot')}
            </Link>
            <button
              type="button"
              onClick={() => toast(lang === 'mr' ? 'डॉक्युमेंट डाउनलोड Tracking मधून उपलब्ध.' : 'Download is available from Tracking page.')}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <FileDown className="h-4 w-4" />
              {t('downloadDocs')}
            </button>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm ring-1 ring-slate-200">
          <div className="text-lg font-bold text-slate-900">{lang === 'mr' ? 'तुमचे अर्ज' : 'Your Applications'}</div>
          {loading ? (
            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              {lang === 'mr' ? 'डेटा लोड होत आहे...' : 'Loading your applications...'}
            </div>
          ) : userApps.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="text-xs font-semibold text-slate-600">
                    <th className="py-3">{lang === 'mr' ? 'टोकन' : 'Token'}</th>
                    <th className="py-3">{lang === 'mr' ? 'डॉक्युमेंट' : 'Document'}</th>
                    <th className="py-3">{lang === 'mr' ? 'तारीख' : 'Date'}</th>
                    <th className="py-3">{lang === 'mr' ? 'स्थिती' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {userApps.slice().reverse().map((a) => (
                    <tr key={a.id} className="border-t border-slate-100">
                      <td className="py-3 font-semibold text-slate-900">{a.tokenId ?? '-'}</td>
                      <td className="py-3 text-slate-700">
                        {lang === 'mr' ? a.docTypeMr : a.docTypeEn}
                      </td>
                      <td className="py-3 text-slate-600">{prettyDate(a.createdAt)}</td>
                      <td className="py-3">
                        <span
                          className={[
                            'inline-flex rounded-full px-3 py-1 text-xs font-semibold',
                            a.status === 'Completed'
                              ? 'bg-green-50 text-green-700'
                              : a.status === 'Verified'
                                ? 'bg-blue-50 text-blue-700'
                                : a.status === 'Processing'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-slate-100 text-slate-700',
                          ].join(' ')}
                        >
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              {lang === 'mr' ? 'अजून अर्ज नाही.' : 'No applications yet.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ApplyDocumentFlow({ lang, authToken }) {
  const t = (k) => LANG[lang][k] ?? k
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [docId, setDocId] = useState(DOCS[0].id)
  const [formDownloaded, setFormDownloaded] = useState(false)
  const [uploads, setUploads] = useState({})
  const [viewModal, setViewModal] = useState(false)
  const [uploadModal, setUploadModal] = useState(false)

  const [apiDocTypes, setApiDocTypes] = useState([])
  const [formResource, setFormResource] = useState(null) // { dataUrl, fileName }

  const docMeta = useMemo(() => DOCS.find((d) => d.id === docId) || DOCS[0], [docId])
  const apiSelectedDoc = useMemo(
    () => apiDocTypes.find((d) => d.docId === docId) || null,
    [apiDocTypes, docId]
  )
  const required = useMemo(() => {
    const apiReq = apiSelectedDoc?.requiredDocs
    if (Array.isArray(apiReq) && apiReq.length) {
      return apiReq.map((r) => ({
        id: r.requiredId,
        en: r.en,
        mr: r.mr,
      }))
    }
    return docMeta.requiredDocs || []
  }, [apiSelectedDoc, docMeta])

  useEffect(() => {
    let cancelled = false
    fetchDocumentTypes()
      .then((data) => {
        if (cancelled) return
        setApiDocTypes(data?.documentTypes ?? [])
      })
      .catch(() => {
        // keep fallback to DOCS constants
        if (cancelled) return
        setApiDocTypes([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!apiDocTypes.length) return
    const exists = apiDocTypes.some((d) => d.docId === docId)
    if (!exists) setDocId(apiDocTypes[0].docId)
  }, [apiDocTypes, docId])

  const steps = useMemo(
    () => [
      { id: 's1', label: t('selectDocument') },
      { id: 's2', label: t('formPreview') },
      { id: 's3', label: t('uploadDocs') },
      { id: 's4', label: t('submit') },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, step]
  )

  // Reset form state when changing document
  useEffect(() => {
    setFormDownloaded(false)
    setFormResource(null)
    setUploads({})
  }, [docId])

  const onNext = async () => {
    if (step === 1) {
      if (!docId) return toast.error(t('selectDocFirst'))
      setStep(2)
      return
    }
    if (step === 2) {
      if (!formDownloaded) {
        toast.error(lang === 'mr' ? 'कृपया प्रथम फॉर्म डाउनलोड करा.' : 'Please download the form first.')
        return
      }
      setStep(3)
      return
    }
    if (step === 3) {
      const missing = required.filter((r) => !uploads[r.id])
      if (missing.length) {
        toast.error(t('uploadAll'))
        setUploadModal(true)
        return
      }
      setStep(4)
      return
    }
    if (step === 4) {
      if (!authToken) {
        toast.error(lang === 'mr' ? 'कृपया लॉगिन करा.' : 'Please login first.')
        return
      }

      const uploadedDocuments = required.map((r) => ({
        requiredId: r.id,
        fileName: uploads[r.id]?.name ?? 'uploaded',
      }))

      const files = required.map((r) => uploads[r.id])
      const hasAll = files.every(Boolean)
      if (!hasAll) {
        toast.error(t('uploadAll'))
        setUploadModal(true)
        return
      }

      try {
        await submitApplication({
          token: authToken,
          docId,
          formDownloaded: true,
          uploadedDocuments,
          files,
        })
        toast.success(t('successfullyApplied'))
        setTimeout(() => {
          toast.success(t('visitOffice'))
          toast(t('bringOriginals'))
        }, 200)
        navigate('/user/dashboard', { replace: true })
      } catch (err) {
        toast.error(err?.message || (lang === 'mr' ? 'सबमिट अयशस्वी.' : 'Submit failed.'))
      }
    }
  }

  const onBack = () => setStep((s) => Math.max(1, s - 1))

  const onDownloadForm = async () => {
    let dataUrl = formResource?.dataUrl
    let fileName = formResource?.fileName

    if (!dataUrl) {
      try {
        const data = await fetchApplicationForm(docId)
        dataUrl = data?.dataUrl
        fileName = data?.fileName
        setFormResource({ dataUrl, fileName })
      } catch (err) {
        toast.error(err?.message || (lang === 'mr' ? 'फॉर्म उपलब्ध नाही.' : 'Form not available.'))
        return
      }
    }

    if (!dataUrl) {
      toast.error(lang === 'mr' ? 'अॅडमिनकडून फॉर्म अजून अपलोड झालेला नाही.' : 'Form is not uploaded by admin yet.')
      return
    }

    setFormDownloaded(true)
    toast.success(t('formDownloaded'))
    // open in new tab (download works via browser)
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = fileName || 'application-form.pdf'
    a.click()
  }

  const onViewForm = () => {
    setViewModal(true)
  }

  const onFilePick = (reqId, file) => {
    if (!file) return
    setUploads((prev) => ({ ...prev, [reqId]: file }))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900">{lang === 'mr' ? 'डॉक्युमेंट अर्ज' : 'Document Application'}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {lang === 'mr'
            ? 'ऑनलाइन अर्जासाठी ४ स्टेप्स.'
            : 'A 4-step online application process.'}
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <Stepper step={step} steps={steps} />

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {step === 1 ? (
              <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
                <div className="text-lg font-bold text-slate-900">{t('selectDocument')}</div>
                <div className="mt-3">
                  <label className="text-sm font-semibold text-slate-900">{lang === 'mr' ? 'डॉक्युमेंट प्रकार' : 'Document Type'}</label>
                  <select
                    className="mt-2 input"
                    value={docId}
                    onChange={(e) => {
                      setDocId(e.target.value)
                      setFormDownloaded(false)
                      setUploads({})
                    }}
                  >
                    {DOCS.map((d, idx) => (
                      <option key={d.id} value={d.id}>
                        {idx + 1}. {d.docTypeEn} ({d.docTypeMr})
                      </option>
                    ))}
                  </select>
                  <div className="mt-3 text-sm text-slate-600">
                    {lang === 'mr' ? 'फॉर्म आणि आवश्यक कागदपत्रे आपोआप दाखवली जातील.' : 'The form and checklist will display automatically.'}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-lg font-bold text-slate-900">{t('formPreview')}</div>
                      <div className="mt-2 text-sm font-semibold text-slate-700">
                        {lang === 'mr' ? docMeta.formTitleMr : docMeta.formTitleEn}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
                      <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                        <FileDown className="h-4 w-4" /> {lang === 'mr' ? 'डाऊनलोड' : 'Download'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={onDownloadForm}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                      <FileDown className="h-4 w-4" />
                      {t('downloadForm')}
                    </button>
                    <button
                      type="button"
                      onClick={onViewForm}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      <Info className="h-4 w-4" />
                      {t('viewForm')}
                    </button>
                  </div>

                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <div className="text-sm font-bold text-amber-800">{lang === 'mr' ? 'अनिवार्य संदेश' : 'Mandatory Message'}</div>
                    <div className="mt-1 text-sm text-amber-900/90">{t('mandatoryMsg')}</div>
                  </div>

                  <div className="mt-3 rounded-2xl bg-green-50 p-4 ring-1 ring-green-100">
                    <div className="text-sm font-semibold text-green-900">{lang === 'mr' ? 'नोंद' : 'Note'}</div>
                    <div className="mt-1 text-sm text-green-900/90">{t('noteMsg')}</div>
                  </div>

                  <div className="mt-4">
                    <div className="text-sm font-semibold text-slate-900">{t('smallInstructions')}</div>
                    <div className="mt-1 text-sm text-slate-600">{lang === 'mr' ? docMeta.instructionsMr : docMeta.instructionsEn}</div>
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-green-50 text-blue-700">
                      <FileUp className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-base font-bold text-slate-900">{lang === 'mr' ? 'फॉर्म डाउनलोड आणि भरल्यानंतरच' : 'After downloading & filling'}</div>
                      <div className="text-sm text-slate-600">{lang === 'mr' ? 'आता आवश्यक कागदपत्रे अपलोड करा.' : 'Now upload your required documents.'}</div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-sm">
                    <div className={formDownloaded ? 'text-green-700' : 'text-slate-500'}>
                      {formDownloaded ? <CheckCircle2 className="h-4 w-4" /> : <Info className="h-4 w-4" />}
                    </div>
                    <div className="text-slate-700">
                      {formDownloaded ? (lang === 'mr' ? 'फॉर्म डाउनलोड पूर्ण.' : 'Form download completed.') : (lang === 'mr' ? 'फॉर्म डाउनलोड आवश्यक.' : 'Form download required.')}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
                  <div className="text-lg font-bold text-slate-900">{t('uploadDocs')}</div>
                  <div className="mt-2 text-sm text-slate-600">
                    {lang === 'mr'
                      ? 'खालील टेबलमधून आवश्यक फाईल्स अपलोड करा.'
                      : 'Upload required files from the table below.'}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-3xl ring-1 ring-slate-200 bg-white">
                  <table className="min-w-[720px] w-full text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="px-4 py-3">{t('requiredDocs')}</th>
                        <th className="px-4 py-3">{t('uploadFile')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {required.map((r) => {
                        const chosen = uploads[r.id]
                        return (
                          <tr key={r.id} className="border-t border-slate-100">
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-900">
                                {lang === 'mr' ? r.mr : r.en}
                              </div>
                              <div className="mt-1 text-xs text-slate-500">
                                {lang === 'mr' ? 'आवश्यक' : 'Required'}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 ring-1 ring-blue-100">
                                  <Upload className="h-4 w-4" />
                                  <span>{t('upload')}</span>
                                  <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0]
                                      onFilePick(r.id, file)
                                    }}
                                  />
                                </label>
                                <div className="text-xs text-slate-600">
                                  {chosen ? (
                                    <span className="font-semibold text-slate-900">{chosen.name}</span>
                                  ) : (
                                    <span>{lang === 'mr' ? 'फाईल निवडा' : 'No file chosen'}</span>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {step === 4 ? (
              <div className="space-y-4">
                <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
                  <div className="text-lg font-bold text-slate-900">{t('submit')}</div>
                  <div className="mt-2 text-sm text-slate-600">
                    {lang === 'mr'
                      ? 'सबमिट करण्यापूर्वी खालील सारांश तपासा.'
                      : 'Review the summary before submitting.'}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
                    <div className="text-sm font-semibold text-slate-900">
                      {lang === 'mr' ? 'निवडलेला डॉक्युमेंट' : 'Selected Document'}
                    </div>
                    <div className="mt-2 text-base font-bold text-slate-900">
                      {lang === 'mr' ? docMeta.docTypeMr : docMeta.docTypeEn}
                    </div>
                    <div className="mt-3 text-sm text-slate-600">
                      {lang === 'mr' ? 'फॉर्म डाउनलोड स्थिती: ' : 'Form download: '}
                      <span className="font-semibold text-slate-900">
                        {formDownloaded ? (lang === 'mr' ? 'पूर्ण' : 'Completed') : (lang === 'mr' ? 'अपूर्ण' : 'Incomplete')}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
                    <div className="text-sm font-semibold text-slate-900">
                      {lang === 'mr' ? 'अपलोड केलेल्या फाईल्स' : 'Uploaded Files'}
                    </div>
                    <div className="mt-2 text-sm text-slate-600">
                      {required.map((r) => uploads[r.id]?.name).filter(Boolean).length}/{required.length}{' '}
                      {lang === 'mr' ? 'कागदपत्रे' : 'documents'}
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      {lang === 'mr'
                        ? 'सबमिट केल्यानंतर टोकन जनरेट होईल.'
                        : 'After submission, token will be generated.'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
                  <button
                    type="button"
                    onClick={onNext}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t('submitApplication')}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-4 lg:col-span-1">
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-green-50 text-blue-700">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {lang === 'mr' ? 'मार्गदर्शन' : 'Guidance'}
                  </div>
                  <div className="text-xs text-slate-600">
                    {lang === 'mr'
                      ? 'वापरकर्त्यासाठी सोपे अनुभव.'
                      : 'Senior-friendly, rural-usable steps.'}
                  </div>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                {[
                  lang === 'mr' ? '1. डॉक्युमेंट निवडा' : '1. Select document',
                  lang === 'mr' ? '2. फॉर्म डाउनलोड/पहा' : '2. Download / view form',
                  lang === 'mr' ? '3. आवश्यक फाईल्स अपलोड करा' : '3. Upload required files',
                  lang === 'mr' ? '4. सबमिट करा' : '4. Submit application',
                ].map((x) => (
                  <div key={x} className="flex items-start gap-2">
                    <span className="mt-1 inline-block h-2 w-2 rounded-full bg-blue-600" />
                    <span>{x}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
              <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'टिप' : 'Tip'}</div>
              <div className="mt-2 text-sm text-slate-600">
                {lang === 'mr'
                  ? 'फॉर्म डाउनलोड करणे अनिवार्य आहे. नंतरही “Upload” स्टेप सुरू करा.'
                  : 'Downloading the form is mandatory. Then proceed to upload.'}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBack}
            disabled={step === 1}
            className={[
              'rounded-2xl px-4 py-3 text-sm font-semibold shadow-sm ring-1 transition-colors',
              step === 1
                ? 'cursor-not-allowed bg-slate-100 text-slate-500 ring-slate-200'
                : 'bg-white text-slate-800 ring-slate-200 hover:bg-slate-50',
            ].join(' ')}
          >
            {t('back')}
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            {step === 4 ? <CheckCircle2 className="h-4 w-4" /> : <StepForward className="h-4 w-4" />}
            {step === 4 ? t('submitApplication') : t('next')}
          </button>
        </div>
      </div>

      <Modal
        open={viewModal}
        title={lang === 'mr' ? 'फॉर्म पूर्वावलोकन' : 'Form Preview'}
        onClose={() => setViewModal(false)}
      >
        {formResource?.dataUrl ? (
          <div className="space-y-3">
            <div className="text-sm text-slate-600">
              {lang === 'mr'
                ? 'खाली PDF प्रिव्ह्यू आहे.'
                : 'PDF preview below.'}
            </div>
            <iframe
              title="Application form"
              src={formResource.dataUrl}
              className="h-[60vh] w-full rounded-2xl border border-slate-200 bg-white"
            />
          </div>
        ) : (
          <div className="text-sm text-slate-600">
            {lang === 'mr' ? 'फॉर्म उपलब्ध नाही.' : 'Form is not available.'}
          </div>
        )}
        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => setViewModal(false)}
            className="rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {lang === 'mr' ? 'ठीक' : 'OK'}
          </button>
        </div>
      </Modal>

      <Modal
        open={uploadModal}
        title={lang === 'mr' ? 'कागदपत्रे अपलोड अपूर्ण' : 'Upload Required Documents'}
        onClose={() => setUploadModal(false)}
      >
        <div className="space-y-2 text-sm text-slate-600">
          <div>
            {lang === 'mr'
              ? 'सबमिट करण्यापूर्वी सर्व आवश्यक फाईल्स निवडा.'
              : 'Please upload all required files before submitting.'}
          </div>
          <div className="rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
            {lang === 'mr'
              ? 'फॉर्म डाउनलोड केल्यानंतरच अपलोड सुरू करा.'
              : 'Download the form first, then upload.'}
          </div>
        </div>
      </Modal>
    </div>
  )
}

function TrackApplicationPage({ lang }) {
  const t = (k) => LANG[lang][k] ?? k
  const [token, setToken] = useState('')
  const [foundApp, setFoundApp] = useState(null)
  const [scanned, setScanned] = useState(null)

  const onSearch = async () => {
    const tokenId = token.trim()
    if (!tokenId) {
      toast.error(lang === 'mr' ? 'टोकन आयडी भरा.' : 'Enter token ID.')
      return
    }

    try {
      const data = await trackToken(tokenId)
      const app = data?.application || null
      const scannedDoc = data?.scannedDocument || null

      if (!app) {
        setFoundApp(null)
        setScanned(null)
        toast.error(t('tokenNotFound'))
        return
      }

      setFoundApp(app)
      setScanned(scannedDoc)
      toast.success(lang === 'mr' ? 'स्टेटस मिळाला.' : 'Status found.')

      if (app.status === 'Completed') {
        toast.success(t('readyCollect'))
        toast(t('emergencyDownload'))
      }
    } catch {
      // Fallback to local demo data if backend isn't running.
      const applications = readStorage(STORAGE.applications, [])
      const scannedDocs = readStorage(STORAGE.scanned, {})
      const app = applications.find((a) => a.tokenId === tokenId)
      if (!app) {
        setFoundApp(null)
        setScanned(null)
        toast.error(t('tokenNotFound'))
        return
      }
      setFoundApp(app)
      setScanned(scannedDocs?.[tokenId] ?? null)
      toast.success(lang === 'mr' ? 'स्टेटस मिळाला.' : 'Status found.')
      if (app.status === 'Completed') {
        toast.success(t('readyCollect'))
        toast(t('emergencyDownload'))
      }
    }
  }

  const statuses = [
    { label: 'Pending', helpEn: 'Awaiting verification', helpMr: 'पडताळणीसाठी प्रतीक्षा' },
    { label: 'Under Verification', helpEn: 'Admin is verifying documents', helpMr: 'कागदपत्रांची पडताळणी सुरू' },
    { label: 'Verified', helpEn: 'Approved for token', helpMr: 'टोकनसाठी मंजूर' },
    { label: 'Processing', helpEn: 'Token generated and processing', helpMr: 'टोकन जनरेट झाले, प्रक्रिया सुरू' },
    { label: 'Completed', helpEn: 'Ready for collection', helpMr: 'जमा करण्यास तयार' },
  ]

  const active = foundApp?.status

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h2 className="text-4xl font-extrabold text-slate-900">{lang === 'mr' ? 'अर्ज ट्रॅक करा' : 'Track Application'}</h2>
        <p className="mt-3 text-lg text-slate-600">
          {lang === 'mr' ? 'टोकन आयडी टाका आणि स्टेटस पहा.' : 'Enter Token ID and view status.'}
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label className="text-base font-bold text-slate-900">{t('tokenId')}</label>
            <div className="mt-3 flex items-center gap-3">
              <input
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input flex-1 py-4 text-base"
                placeholder={lang === 'mr' ? 'उदा. GP-AB123-4567' : 'e.g., GP-AB123-4567'}
              />
              <button
                type="button"
                onClick={onSearch}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-6 py-4 text-base font-bold text-white shadow-sm hover:bg-blue-700"
              >
                <Search className="h-5 w-5" />
                {t('searchToken')}
              </button>
            </div>
          </div>
          {foundApp ? (
            <div className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200 sm:min-w-[300px]">
              <div className="text-sm font-bold text-slate-500">
                {lang === 'mr' ? 'अर्ज क्रमांक' : 'Application'}
              </div>
              <div className="mt-1 text-lg font-extrabold text-slate-900">{foundApp.id}</div>
              <div className="mt-2 text-sm text-slate-600">
                {lang === 'mr' ? 'डॉक्युमेंट: ' : 'Document: '}
                <span className="font-bold text-slate-900">
                  {lang === 'mr' ? foundApp.docTypeMr : foundApp.docTypeEn}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-5">
          {statuses.map((s) => {
            const isActive = active === s.label
            const isCompleted = active === 'Completed' && s.label === 'Completed'
            return (
              <div
                key={s.label}
                className={[
                  'rounded-3xl p-5 ring-1 transition-colors',
                  isActive
                    ? 'bg-blue-50 ring-blue-200'
                    : isCompleted
                      ? 'bg-green-50 ring-green-200'
                      : 'bg-white ring-slate-200 hover:bg-slate-50',
                ].join(' ')}
              >
                <div className="text-base font-extrabold text-slate-900">{s.label}</div>
                <div className="mt-2 text-sm font-semibold text-slate-600">
                  {lang === 'mr' ? s.helpMr : s.helpEn}
                </div>
              </div>
            )
          })}
        </div>

        {foundApp ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
              {foundApp.status === 'Completed' ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600 text-white shadow-sm">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-xl font-extrabold text-slate-900">{t('readyCollect')}</div>
                      <div className="mt-1 text-base text-slate-600">{t('emergencyDownload')}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-base font-medium text-slate-600">
                  {lang === 'mr'
                    ? 'तुमचा अर्ज प्रक्रियेत आहे. प्रगतीसाठी स्टेटस येथे पहा.'
                    : 'Your application is in progress. Check status here regularly.'}
                </div>
              )}
            </div>
            <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex items-center justify-between gap-3">
                <div className="text-base font-bold text-slate-900">{lang === 'mr' ? 'स्कॅन कॉपी' : 'Scanned Copy'}</div>
                {foundApp.status === 'Completed' ? (
                  <div className="text-xs font-semibold text-green-700 bg-green-50 px-3 py-1 rounded-full ring-1 ring-green-200">
                    {lang === 'mr' ? 'उपलब्ध' : 'Available'}
                  </div>
                ) : (
                  <div className="text-xs font-semibold text-slate-600 bg-slate-50 px-3 py-1 rounded-full ring-1 ring-slate-200">
                    {lang === 'mr' ? 'अजून नाही' : 'Not yet'}
                  </div>
                )}
              </div>

              {foundApp.status === 'Completed' ? (
                scanned?.dataUrl ? (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-700 ring-1 ring-slate-200">
                      <div className="font-semibold">{scanned.fileName}</div>
                      <div className="mt-1 text-xs text-slate-600">{lang === 'mr' ? 'PDF preview' : 'PDF preview'}</div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3">
                      <iframe title="Scanned document" src={scanned.dataUrl} className="h-56 w-full rounded-xl bg-white" />
                    </div>
                    <a
                      href={scanned.dataUrl}
                      download={scanned.fileName || 'scanned-copy.pdf'}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
                    >
                      <FileDown className="h-4 w-4" />
                      {lang === 'mr' ? 'डाउनलोड करा' : 'Download'}
                    </a>
                  </div>
                ) : (
                  <div className="mt-4 text-sm text-slate-600">
                    {lang === 'mr' ? 'स्कॅन कॉपी उपलब्ध नाही.' : 'Scanned copy not available in demo.'}
                  </div>
                )
              ) : (
                <div className="mt-4 text-sm text-slate-600">
                  {lang === 'mr' ? 'पूर्ण झाल्यावर स्कॅन कॉपी उपलब्ध होईल.' : 'Scanned copy will be available when completed.'}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
            {lang === 'mr'
              ? 'टोकन आयडी टाकून शोधा.'
              : 'Enter your token ID and click search.'}
          </div>
        )}
      </div>
    </div>
  )
}

function ChatbotPage({ lang }) {
  const [messages, setMessages] = useState([
    {
      id: 'm1',
      from: 'bot',
      text:
        lang === 'mr'
          ? 'नमस्कार! मी चॅटबॉट आहे. तुम्हाला कशी मदत करू शकतो?'
          : 'Hello! I am the Gram Panchayat chatbot. How can I help you?',
    },
  ])
  const [input, setInput] = useState('')
  const chatRef = useRef(null)

  const faqs = readStorage(STORAGE.faqs, null) ?? DEFAULT_FAQ

  useEffect(() => {
    const id = window.setTimeout(() => {
      chatRef.current?.scrollTo({ top: 99999, behavior: 'smooth' })
    }, 50)
    return () => window.clearTimeout(id)
  }, [messages.length])

  const pickBotAnswer = (text) => {
    const query = text.toLowerCase()
    const langKey = lang === 'mr' ? 'aMr' : 'aEn'
    const faq = faqs.find((f) => {
      const q = lang === 'mr' ? (f.qMr || '').toLowerCase() : (f.qEn || '').toLowerCase()
      return q && query.includes(q.split(' ')[0]) // very light matching
    })

    // keyword fallback
    if (query.includes('apply') || query.includes('अर्ज') || query.includes('कसा')) {
      const x = faqs[0]
      return x?.[langKey] ?? (lang === 'mr' ? 'अर्ज करण्यासाठी Step 1-4 पूर्ण करा.' : 'Complete Step 1-4 to apply.')
    }
    if (query.includes('document') || query.includes('documents') || query.includes('कागदपत्र')) {
      const x = faqs[1]
      return x?.[langKey] ?? (lang === 'mr' ? 'Step 3 मध्ये आवश्यक कागदपत्रांची यादी दिसते.' : 'Required documents appear in Step 3.')
    }
    if (query.includes('track') || query.includes('ट्रॅक') || query.includes('token')) {
      const x = faqs[2]
      return x?.[langKey] ?? (lang === 'mr' ? 'Token ID टाकून Tracking पेजवर पाहा.' : 'Use Token ID on the Tracking page.')
    }
    return faq?.[langKey] ?? (lang === 'mr' ? 'कृपया थोडा अधिक स्पष्ट विचारणा करा.' : 'Please ask your question more clearly.')
  }

  const onSend = async (overrideText) => {
    const text = (overrideText ?? input).trim()
    if (!text) return
    const userMsg = { id: `u-${Date.now()}`, from: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setInput('')

    setTimeout(() => {
      ;(async () => {
        try {
          const data = await answerChatbot(text, lang)
          const botText = data?.answer || pickBotAnswer(text)
          setMessages((prev) => [...prev, { id: `b-${Date.now()}`, from: 'bot', text: botText }])
        } catch {
          const botText = pickBotAnswer(text)
          setMessages((prev) => [...prev, { id: `b-${Date.now()}`, from: 'bot', text: botText }])
        }
      })()
    }, 500)
  }

  const quick = [
    { id: 'q1', label: lang === 'mr' ? 'अर्ज कसा करायचा?' : 'How to apply?', text: lang === 'mr' ? 'अर्ज कसा करायचा?' : 'How to apply?' },
    { id: 'q2', label: lang === 'mr' ? 'आवश्यक कागदपत्रे' : 'Required documents', text: lang === 'mr' ? 'आवश्यक कागदपत्रे' : 'Required documents' },
    { id: 'q3', label: lang === 'mr' ? 'अंदाजे वेळ' : 'Time required', text: lang === 'mr' ? 'अंदाजे वेळ किती?' : 'Estimated time for document generation' },
    { id: 'q4', label: lang === 'mr' ? 'अर्ज ट्रॅक करा' : 'Track application', text: lang === 'mr' ? 'अर्ज ट्रॅक कसा करायचा?' : 'How to track application' },
    { id: 'q5', label: lang === 'mr' ? 'फॉर्म डाउनलोड' : 'Download form', text: lang === 'mr' ? 'फॉर्म डाउनलोड मार्गदर्शन' : 'Form download guidance' },
    { id: 'q6', label: lang === 'mr' ? 'मराठी मदत' : 'Marathi help', text: lang === 'mr' ? 'मराठी मदत' : 'Marathi help' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{lang === 'mr' ? 'चॅटबॉट' : 'Chatbot Guidance'}</h2>
          <p className="mt-2 text-sm text-slate-600">
            {lang === 'mr' ? 'मराठी आणि इंग्रजीत मदत.' : 'Help in Marathi and English.'}
          </p>
        </div>
        <div className="rounded-2xl bg-gradient-to-r from-blue-50 to-green-50 p-3 ring-1 ring-slate-200">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bot className="h-4 w-4 text-blue-700" />
            {lang === 'mr' ? 'नागरिक समर्थन' : 'Citizen Support'}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="h-[62vh] min-h-[520px]">
            <div
              ref={chatRef}
              className="h-[calc(62vh-140px)] min-h-[380px] overflow-auto rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200"
            >
              <div className="space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={m.from === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                    {m.from === 'bot' ? (
                      <div className="flex gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-600 text-white">
                          <Bot className="h-4 w-4" />
                        </div>
                        <div className="max-w-[75%] rounded-2xl bg-white p-3 text-sm text-slate-800 ring-1 ring-slate-200">
                          {m.text}
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-[75%] rounded-2xl bg-blue-600 p-3 text-sm font-semibold text-white shadow-sm">
                        {m.text}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex gap-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="input flex-1"
                placeholder={lang === 'mr' ? 'तुमचा प्रश्न लिहा...' : 'Type your question...'}
                onKeyDown={(e) => e.key === 'Enter' && onSend()}
              />
              <button
                type="button"
                onClick={onSend}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
              >
                <MessageSquare className="h-4 w-4" />
                {lang === 'mr' ? 'पाठवा' : 'Send'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <div className="text-lg font-bold text-slate-900">{lang === 'mr' ? 'क्विक बटन्स' : 'Quick Buttons'}</div>
          <div className="mt-4 grid gap-3">
            {quick.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onSend(q.text)}
                className="rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                {q.label}
              </button>
            ))}
          </div>
          <div className="mt-5 rounded-2xl bg-blue-50 p-4 ring-1 ring-blue-100">
            <div className="text-sm font-semibold text-blue-900">
              {lang === 'mr' ? 'वेळेचा अंदाज' : 'Estimated Time'}
            </div>
            <div className="mt-2 text-sm text-blue-900/80">
              {lang === 'mr' ? 'सामान्यतः 3-7 कार्यदिवस.' : 'Typically 3-7 business days.'}
            </div>
            <div className="mt-2 text-xs text-blue-900/70">
              {lang === 'mr' ? 'पडताळणी आणि कागदपत्रांवर अवलंबून.' : 'Depends on document verification.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function FloatingChatWidget({ lang }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      {open ? (
        <div className="fixed bottom-24 right-4 z-50 w-[320px] rounded-3xl bg-white p-4 shadow-lg ring-1 ring-slate-200 md:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'चॅटबॉट' : 'Chatbot'}</div>
                <div className="text-xs text-slate-600">{lang === 'mr' ? 'मदत' : 'Help'}</div>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="rounded-xl p-2 text-sm text-slate-600 hover:bg-slate-100">
              {lang === 'mr' ? 'बंद' : 'Close'}
            </button>
          </div>
          <div className="mt-3 text-sm text-slate-600">
            {lang === 'mr'
              ? 'क्विक उत्तरेसाठी चॅटबॉट पेज उघडा.'
              : 'Open the chatbot page for quick answers.'}
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              navigate('/chatbot')
            }}
            className="mt-3 w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            {lang === 'mr' ? 'चॅटबॉट पेज' : 'Open Chatbot'}
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-green-700 text-white shadow-lg hover:shadow-[0_18px_60px_rgba(234,88,12,0.28)] md:hidden"
        aria-label="Chatbot"
      >
        <Bot className="h-5 w-5" />
      </button>
    </>
  )
}

function AdminLayout({ lang, session, children, onLogout }) {
  const { pathname } = useLocation()
  const nav = [
    { id: 'dashboard', labelEn: 'Dashboard', labelMr: 'डॅशबोर्ड', icon: <LayoutDashboard className="h-4 w-4" />, to: '/admin/dashboard' },
    { id: 'requests', labelEn: 'User Requests', labelMr: 'वापरकर्ता अर्ज', icon: <Users className="h-4 w-4" />, to: '/admin/requests' },
    { id: 'verify', labelEn: 'Verify Documents', labelMr: 'दस्तऐवज पडताळणी', icon: <ShieldCheck className="h-4 w-4" />, to: '/admin/verify' },
    { id: 'token', labelEn: 'Generate Token', labelMr: 'टोकन जनरेट', icon: <Sparkles className="h-4 w-4" />, to: '/admin/token' },
    { id: 'status', labelEn: 'Update Status', labelMr: 'स्टेटस अपडेट', icon: <RefreshCcw className="h-4 w-4" />, to: '/admin/status' },
    { id: 'scan', labelEn: 'Upload Scanned Copy', labelMr: 'स्कॅन कॉपी अपलोड', icon: <FileUp className="h-4 w-4" />, to: '/admin/scanned' },
    { id: 'forms', labelEn: 'Manage Forms', labelMr: 'फॉर्म व्यवस्थापन', icon: <FileDown className="h-4 w-4" />, to: '/admin/forms' },
    { id: 'chatbot', labelEn: 'Chatbot Management', labelMr: 'चॅटबॉट व्यवस्थापन', icon: <Bot className="h-4 w-4" />, to: '/admin/chatbot' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full lg:w-72">
          <div className="rounded-3xl border-t-4 border-t-orange-300 bg-white p-4 shadow-sm ring-1 ring-orange-200/40">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'अॅडमिन पॅनेल' : 'Admin Panel'}</div>
                <div className="mt-1 text-xs text-slate-600">
                  {lang === 'mr' ? 'कागदपत्रे आणि फॉर्म व्यवस्थापन' : 'Verify docs and manage forms'}
                </div>
              </div>
              <div className="rounded-2xl bg-blue-50 p-2 text-blue-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
            </div>
            <nav className="mt-5 space-y-1">
              {nav.map((n) => {
                const active = pathname.startsWith(n.to)
                return (
                  <Link
                    key={n.id}
                    to={n.to}
                    className={[
                      'flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ring-1 transition-colors',
                      active
                        ? 'bg-blue-600 text-white ring-blue-700'
                        : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50',
                    ].join(' ')}
                  >
                    {n.icon}
                    {lang === 'mr' ? n.labelMr : n.labelEn}
                  </Link>
                )
              })}
            </nav>

            <div className="mt-5">
              <Link
                to="/login"
                onClick={() => onLogout?.()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold ring-1 ring-red-200 text-red-700 hover:bg-red-50"
              >
                {lang === 'mr' ? 'बाहेर पडा' : 'Logout'}
              </Link>
            </div>
          </div>
        </aside>
        <section className="flex-1">
          <div className="rounded-3xl border-t-4 border-t-green-700 bg-white p-6 shadow-sm ring-1 ring-stone-200/80">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">
                {lang === 'mr' ? 'आपण लॉगिन केलेले आहात:' : 'Signed in as:'}{' '}
                <span className="font-semibold text-slate-900">{session?.adminName || 'Admin'}</span>
              </div>
            </div>
            <div className="mt-5">{children}</div>
          </div>
        </section>
      </div>
    </div>
  )
}

function AdminDashboardPage({ lang, authToken }) {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    verified: 0,
    completed: 0,
  })

  useEffect(() => {
    let cancelled = false

    const fallback = () => {
      const applications = readStorage(STORAGE.applications, [])
      const pending = applications.filter((a) => a.status === 'Pending' || a.status === 'Under Verification').length
      const verified = applications.filter((a) => a.status === 'Verified').length
      const completed = applications.filter((a) => a.status === 'Completed').length
      const total = applications.length
      if (cancelled) return
      setStats({ total, pending, verified, completed })
    }

    if (!authToken) {
      fallback()
      return
    }

    const statuses = ['Pending', 'Under Verification', 'Verified', 'Processing', 'Completed']
    Promise.all(statuses.map((s) => adminGetRequests({ token: authToken, status: s }).catch(() => ({ applications: [] }))))
      .then((results) => {
        if (cancelled) return
        const allApps = results.flatMap((r) => r.applications ?? [])
        const pending = allApps.filter((a) => a.status === 'Pending' || a.status === 'Under Verification').length
        const verified = allApps.filter((a) => a.status === 'Verified').length
        const completed = allApps.filter((a) => a.status === 'Completed').length
        setStats({ total: allApps.length, pending, verified, completed })
      })
      .catch(() => fallback())

    return () => {
      cancelled = true
    }
  }, [authToken])

  const cards = [
    { label: lang === 'mr' ? 'एकूण अर्ज' : 'Total Applications', value: stats.total, icon: <Users className="h-5 w-5" />, cls: 'from-blue-50 to-blue-100' },
    { label: lang === 'mr' ? 'प्रलंबित/पडताळणी' : 'Pending / Verification', value: stats.pending, icon: <RefreshCcw className="h-5 w-5" />, cls: 'from-amber-50 to-amber-100' },
    { label: lang === 'mr' ? 'पडताळलेले' : 'Verified', value: stats.verified, icon: <ShieldCheck className="h-5 w-5" />, cls: 'from-green-50 to-green-100' },
    { label: lang === 'mr' ? 'पूर्ण' : 'Completed', value: stats.completed, icon: <CheckCircle2 className="h-5 w-5" />, cls: 'from-green-50 to-green-100' },
  ]
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'डॅशबोर्ड' : 'Dashboard'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr' ? 'वापरकर्ता विनंत्या आणि स्टेटस पहा.' : 'Review requests and workflow status.'}
          </div>
        </div>
        <div className="rounded-2xl bg-blue-50 p-3 ring-1 ring-blue-100 text-sm font-semibold text-blue-900">
          {lang === 'mr' ? 'डेमो डेटा' : 'Demo Data'}
        </div>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-3xl bg-gradient-to-br p-5 shadow-sm ring-1 ring-slate-200 from-white to-white">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-slate-600">{c.label}</div>
              <div className="rounded-xl bg-white p-2 text-blue-700 ring-1 ring-slate-200">{c.icon}</div>
            </div>
            <div className="mt-3 text-2xl font-bold text-slate-900">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
        <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'सध्या काय चालू आहे?' : 'What’s happening now?'}</div>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            <div className="flex items-start gap-2">
              <span className="mt-2 inline-block h-2 w-2 rounded-full bg-blue-600" />
              <span>
                {lang === 'mr'
                  ? 'Verify Documents मध्ये कागदपत्रे तुलना करा.'
                  : 'Compare docs in “Verify Documents” section.'}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="mt-2 inline-block h-2 w-2 rounded-full bg-green-600" />
              <span>
                {lang === 'mr'
                  ? 'Verified झाल्यावर token generate करा.'
                  : 'Generate token after verification.'}
              </span>
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <Link to="/admin/requests" className="rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700">
              {lang === 'mr' ? 'अर्ज पहा' : 'View Requests'}
            </Link>
            <Link to="/admin/forms" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
              {lang === 'mr' ? 'फॉर्म व्यवस्थापन' : 'Manage Forms'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function AdminRequestsPage({ lang, authToken }) {
  const [pendingApps, setPendingApps] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    const fallback = () => {
      const applications = readStorage(STORAGE.applications, [])
      const localPending = applications
        .filter((a) => a.status === 'Pending' || a.status === 'Under Verification')
        .slice()
        .reverse()
      if (cancelled) return
      setPendingApps(localPending)
      setLoading(false)
    }

    if (!authToken) {
      fallback()
      return
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    adminGetRequests({ token: authToken })
      .then((data) => {
        if (cancelled) return
        const apps = data?.applications ?? []
        setPendingApps(apps.slice().reverse())
        setLoading(false)
      })
      .catch(() => fallback())

    return () => {
      cancelled = true
    }
  }, [authToken])

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'वापरकर्ता विनंत्या' : 'User Requests'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr' ? 'फॉर्म डाउनलोड स्थिती आणि अपलोड तपासा.' : 'Review download status and uploaded files.'}
          </div>
        </div>
        <Link to="/admin/verify" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
          {lang === 'mr' ? 'पडताळणी' : 'Verify'}
        </Link>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
          {lang === 'mr' ? 'डेटा लोड होत आहे...' : 'Loading requests...'}
        </div>
      ) : pendingApps.length ? (
        <div className="overflow-x-auto rounded-3xl ring-1 ring-slate-200 bg-white">
          <table className="min-w-[920px] w-full text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">{lang === 'mr' ? 'अर्जदार नाव' : 'Applicant Name'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'डॉक्युमेंट प्रकार' : 'Document Type'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'तारीख' : 'Date'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'अपलोड केलेल्या फाईल्स' : 'Uploaded Files'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'फॉर्म डाउनलोड' : 'Form Download Status'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'स्थिती' : 'Status'}</th>
                <th className="px-4 py-3">{lang === 'mr' ? 'Action' : 'Action'}</th>
              </tr>
            </thead>
            <tbody>
              {pendingApps.map((a) => (
                <tr key={a._id || a.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-semibold text-slate-900">{a.applicantName}</td>
                  <td className="px-4 py-3 text-slate-700">{lang === 'mr' ? a.docTypeMr : a.docTypeEn}</td>
                  <td className="px-4 py-3 text-slate-600">{prettyDate(a.createdAt)}</td>
                  <td className="px-4 py-3 text-slate-700">
                    <div className="max-w-[260px] truncate">
                      {a.uploadedDocuments?.slice(0, 2).map((u) => u.fileName).join(', ')}
                      {a.uploadedDocuments?.length > 2 ? '…' : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{a.onlineFormDownloadStatus || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'inline-flex rounded-full px-3 py-1 text-xs font-semibold',
                        a.status === 'Pending'
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-blue-50 text-blue-700',
                      ].join(' ')}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/verify/${a._id || a.id}`}
                      className="rounded-2xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      {lang === 'mr' ? 'पडताळा' : 'Verify'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
          {lang === 'mr' ? 'No requests found.' : 'No requests found.'}
        </div>
      )}
    </div>
  )
}

function AdminVerifyPage({ lang, authToken }) {
  const { applicationId } = useParams()
  const navigate = useNavigate()
  const t = (k) => LANG[lang][k] ?? k
  const [app, setApp] = useState(null)
  const [loading, setLoading] = useState(true)
  const [compareMode, setCompareMode] = useState('online') // for future

  const [actionNote] = useState('')

  useEffect(() => {
    let cancelled = false
    const fallback = () => {
      const applications = readStorage(STORAGE.applications, [])
      const localApp = applications.find((a) => a.id === applicationId || a._id === applicationId) || null
      if (cancelled) return
      setApp(localApp)
      setLoading(false)
    }

    if (!authToken) {
      fallback()
      return
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    adminGetRequest({ token: authToken, applicationId })
      .then((data) => {
        if (cancelled) return
        setApp(data?.application || null)
        setLoading(false)
      })
      .catch(() => fallback())

    return () => {
      cancelled = true
    }
  }, [authToken, applicationId])

  if (loading) {
    return (
      <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
        {lang === 'mr' ? 'डेटा लोड होत आहे...' : 'Loading data...'}
      </div>
    )
  }

  if (!app) {
    return (
      <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
        {lang === 'mr' ? 'कृपया अर्ज निवडा.' : 'Please select a request.'}
      </div>
    )
  }

  const uploaded = app.uploadedDocuments || []
  const apiBase = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '')

  const getDocumentUrl = (doc) => {
    if (doc?.fileUrl) return doc.fileUrl
    if (doc?.filePath) return `${apiBase}${doc.filePath.startsWith('/') ? doc.filePath : `/${doc.filePath}`}`
    if (doc?.dataUrl) return doc.dataUrl
    return null
  }

  const onDecision = async (decision) => {
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया लॉगिन करा.' : 'Please login.')
      return
    }
    try {
      await adminVerifyRequest({ token: authToken, applicationId, decision })
      toast.success(
        decision === 'approve'
          ? lang === 'mr'
            ? 'दस्तऐवज मान्य.'
            : 'Documents approved.'
          : decision === 'reject'
            ? lang === 'mr'
              ? 'नाकारले.'
              : 'Rejected.'
            : lang === 'mr'
              ? 'पुन्हा सादर करा.'
              : 'Resubmission requested.'
      )
      if (decision === 'approve') navigate('/admin/token')
      else navigate('/admin/requests')
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'ऑपरेशन अयशस्वी.' : 'Operation failed.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'दस्तऐवज पडताळणी' : 'Verify Documents'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr'
              ? 'प्रत्येक अपलोड केलेल्या दस्तऐवजासाठी पहा/डाउनलोड वापरून तपासा, नंतर खाली स्थिती अपडेट करा.'
              : 'Use View / Download on each uploaded file to check it, then update status below.'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/requests')}
          className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          {lang === 'mr' ? 'परत' : 'Back'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'अर्जदार माहिती' : 'Applicant Details'}</div>
          <div className="mt-3 text-sm text-slate-700">
            <div><span className="font-semibold">{lang === 'mr' ? 'नाव: ' : 'Name: '}</span>{app.applicantName}</div>
            <div className="mt-1"><span className="font-semibold">{lang === 'mr' ? 'डॉक्युमेंट: ' : 'Document: '}</span>{lang === 'mr' ? app.docTypeMr : app.docTypeEn}</div>
            <div className="mt-1"><span className="font-semibold">{lang === 'mr' ? 'तारीख: ' : 'Date: '}</span>{prettyDate(app.createdAt)}</div>
            <div className="mt-1"><span className="font-semibold">{lang === 'mr' ? 'स्थिती: ' : 'Status: '}</span><span className="font-bold">{app.status}</span></div>
          </div>
        </div>
        <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{t('compare')}</div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setCompareMode('online')}
              className={['rounded-2xl px-4 py-2 text-sm font-semibold ring-1', compareMode === 'online' ? 'bg-white text-slate-900 ring-blue-200' : 'bg-transparent text-slate-700 ring-slate-200'].join(' ')}
            >
              {lang === 'mr' ? 'ऑनलाइन' : 'Online'}
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('offline')}
              className={['rounded-2xl px-4 py-2 text-sm font-semibold ring-1', compareMode === 'offline' ? 'bg-white text-slate-900 ring-blue-200' : 'bg-transparent text-slate-700 ring-slate-200'].join(' ')}
            >
              {lang === 'mr' ? 'ऑफलाइन' : 'Offline'}
            </button>
          </div>
          <div className="mt-3 text-sm text-slate-600">
            {lang === 'mr'
              ? 'या डेमोत ऑफलाइन डॉक्युमेंट नाव placeholders आहेत.'
              : 'In this demo, offline documents are simulated placeholders.'}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200">
        <table className="min-w-[820px] w-full text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3">{lang === 'mr' ? 'कागदपत्र' : 'Document'}</th>
              <th className="px-4 py-3">{lang === 'mr' ? 'ऑनलाइन' : 'Online Upload'}</th>
              <th className="px-4 py-3">{lang === 'mr' ? 'ऑफलाइन' : 'Offline Provided'}</th>
              <th className="px-4 py-3">{lang === 'mr' ? 'कृती' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {uploaded.map((u, idx) => (
              <tr key={u.requiredId || idx} className="border-t border-slate-100">
                <td className="px-4 py-3 font-semibold text-slate-900">{u.requiredId}</td>
                <td className="px-4 py-3 text-slate-700">{u.fileName}</td>
                <td className="px-4 py-3 text-slate-700">
                  {compareMode === 'offline' ? `${u.fileName} (verified)` : `${u.fileName} (check offline)` }
                </td>
                <td className="px-4 py-3">
                  {getDocumentUrl(u) ? (
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={getDocumentUrl(u)}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        {lang === 'mr' ? 'पहा' : 'View'}
                      </a>
                      <a
                        href={getDocumentUrl(u)}
                        download={u.fileName || 'document'}
                        className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
                      >
                        {lang === 'mr' ? 'डाउनलोड' : 'Download'}
                      </a>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">{lang === 'mr' ? 'फाइल उपलब्ध नाही' : 'File unavailable'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-600">
            {lang === 'mr'
              ? 'तुमचा निर्णय निवडा. Approved असल्यास पुढे token जनरेट होईल.'
              : 'Choose an action. Approval allows token generation.'}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onDecision('approve')}
              className="rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700"
            >
              {lang === 'mr' ? 'Approve' : 'Approve'}
            </button>
            <button
              type="button"
              onClick={() => onDecision('reject')}
              className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-red-200 hover:bg-red-50"
            >
              {lang === 'mr' ? 'Reject' : 'Reject'}
            </button>
            <button
              type="button"
              onClick={() => onDecision('resubmit')}
              className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-amber-200 hover:bg-amber-50"
            >
              {lang === 'mr' ? 'Resubmit' : 'Resubmit'}
            </button>
          </div>
        </div>
        {actionNote ? <div className="mt-3 text-sm text-slate-600">{actionNote}</div> : null}
      </div>
    </div>
  )
}

function AdminTokenPage({ lang, authToken }) {
  const navigate = useNavigate()
  const [verifiedApps, setVerifiedApps] = useState([])
  const [appsWithToken, setAppsWithToken] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadingTokenList, setLoadingTokenList] = useState(false)
  const [selectedAppId, setSelectedAppId] = useState('')
  const [lastGeneratedTokenId, setLastGeneratedTokenId] = useState('')

  const fallbackEligible = () => {
    const applications = readStorage(STORAGE.applications, [])
    return applications.filter((a) => !a.tokenId)
  }

  const fallbackWithToken = () => {
    const applications = readStorage(STORAGE.applications, [])
    return applications.filter((a) => a.tokenId)
  }

  const refreshLists = useCallback(
    async (opts = {}) => {
      const quiet = opts.quiet === true
      if (!quiet) {
        setLoading(true)
        setLoadingTokenList(true)
      }
      try {
        if (!authToken) {
          const eligible = fallbackEligible()
          setVerifiedApps(eligible)
          setSelectedAppId(eligible[0]?._id || eligible[0]?.id || '')
          setAppsWithToken(fallbackWithToken().slice().reverse())
          return
        }

        const [pendingRes, underVerRes, verifiedRes, processingRes, completedRes] = await Promise.all([
          adminGetRequests({ token: authToken, status: 'Pending' }),
          adminGetRequests({ token: authToken, status: 'Under Verification' }),
          adminGetRequests({ token: authToken, status: 'Verified' }),
          adminGetRequests({ token: authToken, status: 'Processing' }),
          adminGetRequests({ token: authToken, status: 'Completed' }),
        ])
        const allApps = [
          ...(pendingRes?.applications ?? []),
          ...(underVerRes?.applications ?? []),
          ...(verifiedRes?.applications ?? []),
          ...(processingRes?.applications ?? []),
          ...(completedRes?.applications ?? [])
        ]
        const eligible = allApps.filter((a) => !a.tokenId)
        setVerifiedApps(eligible)
        setSelectedAppId(eligible[0]?._id || eligible[0]?.id || '')

        const withTokenMap = new Map()
        for (const a of allApps) {
          if (!a?.tokenId) continue
          const key = String(a._id || a.id || a.tokenId)
          withTokenMap.set(key, a)
        }
        setAppsWithToken(
          Array.from(withTokenMap.values()).sort((x, y) => {
            const tx = new Date(x.createdAt || 0).getTime()
            const ty = new Date(y.createdAt || 0).getTime()
            return ty - tx
          })
        )
      } catch {
        const eligible = fallbackEligible()
        setVerifiedApps(eligible)
        setSelectedAppId(eligible[0]?._id || eligible[0]?.id || '')
        setAppsWithToken(fallbackWithToken().slice().reverse())
      } finally {
        if (!quiet) {
          setLoading(false)
          setLoadingTokenList(false)
        }
      }
    },
    [authToken]
  )

  useEffect(() => {
    refreshLists()
  }, [refreshLists])

  const eligible = verifiedApps

  const copyTokenId = async (tokenId) => {
    if (!tokenId) return
    try {
      await navigator.clipboard.writeText(tokenId)
      toast.success(lang === 'mr' ? 'टोकन कॉपी झाला.' : 'Token ID copied.')
    } catch {
      toast.error(lang === 'mr' ? 'कॉपी अयशस्वी.' : 'Copy failed.')
    }
  }

  const onGenerate = async () => {
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया अॅडमिन लॉगिन करा.' : 'Please login as admin.')
      return
    }
    if (!selectedAppId) {
      toast.error(lang === 'mr' ? 'अर्ज निवडा.' : 'Select a request.')
      return
    }

    try {
      const data = await adminGenerateToken({ token: authToken, applicationId: selectedAppId })
      const tokenId = data?.tokenId
      if (tokenId) setLastGeneratedTokenId(tokenId)
      toast.success(
        lang === 'mr' ? `टोकन जनरेट: ${tokenId}` : `Token generated: ${tokenId}`
      )
      await refreshLists({ quiet: true })
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'टोकन जनरेट अयशस्वी.' : 'Token generation failed.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'टोकन जनरेट' : 'Generate Token'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr'
              ? 'Verified अर्जासाठी टोकन द्या. टोकन आयडी खाली दिसेल — ट्रॅकिंग स्टेटस अपडेट करताना वापरा.'
              : 'Generate a token for a verified request. The token ID is shown below—use it when updating tracking status.'}
          </div>
        </div>
        <Link to="/admin/requests" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
          {lang === 'mr' ? 'विनंत्या' : 'Requests'}
        </Link>
      </div>

      {lastGeneratedTokenId ? (
        <div className="rounded-3xl bg-green-50 p-5 ring-2 ring-green-200">
          <div className="text-sm font-bold text-green-900">
            {lang === 'mr' ? 'नवीन टोकन आयडी' : 'New token ID'}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="rounded-xl bg-white px-3 py-2 text-base font-semibold text-slate-900 ring-1 ring-green-200">
              {lastGeneratedTokenId}
            </code>
            <button
              type="button"
              onClick={() => copyTokenId(lastGeneratedTokenId)}
              className="inline-flex items-center gap-2 rounded-2xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
            >
              <Copy className="h-4 w-4" />
              {lang === 'mr' ? 'कॉपी' : 'Copy'}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate('/admin/status', { state: { tokenId: lastGeneratedTokenId } })}
              className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {lang === 'mr' ? 'स्टेटस अपडेट करा' : 'Update tracking status'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin/scanned', { state: { tokenId: lastGeneratedTokenId } })}
              className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {lang === 'mr' ? 'स्कॅन कॉपी अपलोड' : 'Upload scanned copy'}
            </button>
          </div>
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
          {lang === 'mr' ? 'डेटा लोड होत आहे...' : 'Loading...'}
        </div>
      ) : eligible.length ? (
        <div className="rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200">
          <label className="text-sm font-semibold text-slate-900">
            {lang === 'mr' ? 'अर्ज निवडा' : 'Select Request'}
          </label>
          <select
            className="mt-2 input"
            value={selectedAppId}
            onChange={(e) => setSelectedAppId(e.target.value)}
          >
            {eligible.map((a) => (
              <option key={a._id || a.id} value={a._id || a.id}>
                {a.applicantName} - {lang === 'mr' ? a.docTypeMr : a.docTypeEn}
              </option>
            ))}
          </select>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onGenerate}
              className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {lang === 'mr' ? 'टोकन जनरेट करा' : 'Generate Token'}
            </button>
            <button
              type="button"
              onClick={() => toast(lang === 'mr' ? 'वापरकर्त्याला SMS/Email पाठवणे UI डेमोत नाही.' : 'Sending SMS/Email not connected in demo UI.')}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {lang === 'mr' ? 'वापरकर्त्यास पाठवा' : 'Send token to user'}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-slate-50 p-6 text-sm text-slate-600 ring-1 ring-slate-200">
          {lang === 'mr'
            ? 'टोकन जनरेटसाठी कोणतेही पात्र अर्ज नाहीत.'
            : 'No eligible verified requests for token generation.'}
        </div>
      )}

      <div className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <div className="text-sm font-bold text-slate-900">
          {lang === 'mr' ? 'सक्रिय टोकन (ट्रॅकिंगसाठी)' : 'Active tokens (for tracking)'}
        </div>
        <div className="mt-1 text-xs text-slate-600">
          {lang === 'mr'
            ? 'खालील टोकन आयडी "स्टेटस अपडेट" पृष्ठावर टाकून स्थिती बदला.'
            : 'Use these token IDs on the Update Status page to change tracking state.'}
        </div>
        {loadingTokenList ? (
          <div className="mt-4 text-sm text-slate-600">{lang === 'mr' ? 'लोड होत आहे...' : 'Loading...'}</div>
        ) : appsWithToken.length ? (
          <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-slate-100">
            <table className="min-w-[640px] w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-3 py-2">{lang === 'mr' ? 'अर्जदार' : 'Applicant'}</th>
                  <th className="px-3 py-2">{lang === 'mr' ? 'डॉक्युमेंट' : 'Document'}</th>
                  <th className="px-3 py-2">{lang === 'mr' ? 'टोकन आयडी' : 'Token ID'}</th>
                  <th className="px-3 py-2">{lang === 'mr' ? 'स्थिती' : 'Status'}</th>
                  <th className="px-3 py-2">{lang === 'mr' ? 'कृती' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {appsWithToken.map((a) => (
                  <tr key={a._id || a.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-medium text-slate-900">{a.applicantName}</td>
                    <td className="px-3 py-2 text-slate-700">{lang === 'mr' ? a.docTypeMr : a.docTypeEn}</td>
                    <td className="px-3 py-2">
                      <code className="text-xs font-semibold text-slate-900">{a.tokenId}</code>
                    </td>
                    <td className="px-3 py-2 text-slate-700">{a.status}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => copyTokenId(a.tokenId)}
                          className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                        >
                          {lang === 'mr' ? 'कॉपी' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate('/admin/status', { state: { tokenId: a.tokenId } })}
                          className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          {lang === 'mr' ? 'स्टेटस' : 'Status'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 text-sm text-slate-600">
            {lang === 'mr' ? 'अजून कोणतेही टोकन नाहीत.' : 'No tokens issued yet.'}
          </div>
        )}
      </div>
    </div>
  )
}

function AdminUpdateStatusPage({ lang, authToken }) {
  const location = useLocation()
  const t = (k) => LANG[lang][k] ?? k
  const [tokenId, setTokenId] = useState('')
  const [status, setStatus] = useState(STATUSES[0])
  const [currentApp, setCurrentApp] = useState(null)
  const [loading, setLoading] = useState(false)

  const loadApplicationByToken = async (rawId, opts = {}) => {
    const silent = opts.silent === true
    const id = String(rawId || '').trim()
    if (!id) return
    setLoading(true)
    try {
      const data = await trackToken(id)
      setCurrentApp(data?.application || null)
      setStatus(data?.application?.status || STATUSES[0])
      if (!silent) toast.success(lang === 'mr' ? 'डेटा मिळाला.' : 'Data loaded.')
    } catch {
      setCurrentApp(null)
      if (!silent) toast.error(t('tokenNotFound'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fromNav = location.state?.tokenId
    if (typeof fromNav !== 'string' || !fromNav.trim()) return
    const id = fromNav.trim()
    setTokenId(id)
    loadApplicationByToken(id, { silent: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply router state when landing from Generate Token
  }, [location.key])

  const onSearch = async () => {
    const id = tokenId.trim()
    if (!id) {
      toast.error(lang === 'mr' ? 'टोकन आयडी भरा.' : 'Enter token ID.')
      return
    }
    await loadApplicationByToken(id)
  }

  const onSave = async () => {
    const id = tokenId.trim()
    if (!id) return
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया अॅडमिन लॉगिन करा.' : 'Please login as admin.')
      return
    }
    try {
      await adminUpdateTokenStatus({ token: authToken, tokenId: id, status })
      toast.success(lang === 'mr' ? 'स्टेटस अपडेट झाले.' : 'Status updated.')
      await onSearch()
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'अपयश.' : 'Failed.'))
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'स्टेटस अपडेट' : 'Update Status'}</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2 rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200">
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-sm font-semibold text-slate-900">{lang === 'mr' ? 'टोकन आयडी' : 'Token ID'}</label>
              <input
                className="input mt-2"
                value={tokenId}
                onChange={(e) => setTokenId(e.target.value)}
                placeholder={lang === 'mr' ? 'उदा. GP-XXXX-1234' : 'e.g., GP-XXXX-1234'}
              />
              <button
                type="button"
                onClick={onSearch}
                className="mt-3 w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? (lang === 'mr' ? 'शोधत आहे...' : 'Searching...') : t('searchToken')}
              </button>
            </div>
            <div>
              <label className="text-sm font-semibold text-slate-900">{lang === 'mr' ? 'स्थिती निवडा' : 'Select Status'}</label>
              <select className="mt-2 input" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={onSave}
              className="rounded-2xl bg-green-600 px-5 py-3 text-sm font-semibold text-white hover:bg-green-700"
            >
              {lang === 'mr' ? 'सेव्ह' : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => toast(lang === 'mr' ? 'टोकन आयडी टाकून Search करा.' : 'Enter token ID then Search.')}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              {lang === 'mr' ? 'माहिती' : 'Info'}
            </button>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'प्रिव्ह्यू' : 'Preview'}</div>
          <div className="mt-3 text-sm text-slate-600">
            {currentApp ? (
              <>
                <div>
                  <div className="text-xs font-semibold text-slate-500">{lang === 'mr' ? 'टोकन आयडी' : 'Token ID'}</div>
                  <span className="font-mono text-sm font-bold text-slate-900">{currentApp.tokenId}</span>
                </div>
                <div className="mt-1">
                  {lang === 'mr' ? 'नाव:' : 'Name: '} <span className="font-semibold">{currentApp.applicantName}</span>
                </div>
                <div className="mt-1">{lang === 'mr' ? currentApp.docTypeMr : currentApp.docTypeEn}</div>
                <div className="mt-1">
                  {lang === 'mr' ? 'आत्ता:' : 'Current: '} <span className="font-semibold">{currentApp.status}</span>
                </div>
              </>
            ) : (
              <div>{lang === 'mr' ? 'डेटा नाही.' : 'No data.'}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function AdminScannedCopyPage({ lang, authToken }) {
  const location = useLocation()
  const [tokenId, setTokenId] = useState('')
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [previewFileName, setPreviewFileName] = useState('')
  const [app, setApp] = useState(null)
  const [loading, setLoading] = useState(false)

  const onPick = async (f) => {
    setFile(f)
    if (!f) return
    const dataUrl = await fileToDataUrl(f)
    setPreviewUrl(dataUrl)
    setPreviewFileName(f.name)
  }

  const loadTokenDetails = async (rawId) => {
    const id = String(rawId || '').trim()
    if (!id) return
    setLoading(true)
    try {
      const data = await trackToken(id)
      setApp(data?.application || null)
      const scanned = data?.scannedDocument || null
      if (scanned?.dataUrl) {
        setPreviewUrl(scanned.dataUrl)
        setPreviewFileName(scanned.fileName || 'scanned.pdf')
      }
    } catch {
      setApp(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const fromNav = location.state?.tokenId
    if (typeof fromNav !== 'string' || !fromNav.trim()) return
    const id = fromNav.trim()
    setTokenId(id)
    loadTokenDetails(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply router state when landing from Generate Token
  }, [location.key])

  const onSearch = async () => {
    const id = tokenId.trim()
    if (!id) return
    await loadTokenDetails(id)
  }

  const onUpload = async () => {
    const id = tokenId.trim()
    if (!id || !file || !previewUrl) {
      toast.error(lang === 'mr' ? 'टोकन आणि फाईल निवडा.' : 'Select token and file.')
      return
    }
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया अॅडमिन लॉगिन करा.' : 'Please login as admin.')
      return
    }
    try {
      await adminUploadScanned({ token: authToken, tokenId: id, file })
      toast.success(lang === 'mr' ? 'स्कॅन कॉपी अपलोड झाली.' : 'Scanned copy uploaded.')
      await onSearch()
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'अपलोड अयशस्वी.' : 'Upload failed.'))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'स्कॅन कॉपी अपलोड' : 'Upload Scanned Copy'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr'
              ? 'टोकनच्या आधारावर अंतिम डॉक्युमेंट जोडा.'
              : 'Upload final scanned document for token tracking.'}
          </div>
        </div>
        <Link to="/admin/token" className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50">
          {lang === 'mr' ? 'टोकन' : 'Token'}
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200">
          <label className="text-sm font-semibold text-slate-900">{lang === 'mr' ? 'टोकन आयडी' : 'Token ID'}</label>
          <input
            className="input mt-2"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            placeholder={lang === 'mr' ? 'उदा. GP-AB123-4567' : 'e.g., GP-AB123-4567'}
          />
          <button
            type="button"
            onClick={onSearch}
            className="mt-3 w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            disabled={loading}
          >
            {loading ? (lang === 'mr' ? 'शोधत आहे...' : 'Searching...') : (lang === 'mr' ? 'शोधा' : 'Search')}
          </button>
          <div className="mt-4">
            <div className="text-sm font-semibold text-slate-900">{lang === 'mr' ? 'PDF फाईल अपलोड करा' : 'Upload PDF file'}</div>
            <div className="mt-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
                <FileUp className="h-4 w-4" /> {lang === 'mr' ? 'फाईल निवडा' : 'Choose file'}
                <input
                  type="file"
                  className="hidden"
                  accept="application/pdf"
                  onChange={(e) => onPick(e.target.files?.[0])}
                />
              </label>
            </div>
            {file ? <div className="mt-2 text-sm text-slate-700">{file.name}</div> : null}
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={onUpload}
              className="w-full rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
            >
              {lang === 'mr' ? 'अपलोड करा' : 'Upload'}
            </button>
          </div>
          <div className="mt-3 text-xs text-slate-500">
            {lang === 'mr' ? 'अपलोड केल्यानंतर Tracking मध्ये डाउनलोड उपलब्ध होईल.' : 'After upload, Tracking page will show downloadable copy.'}
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'प्रिव्ह्यू' : 'Preview'}</div>
          <div className="mt-2 text-sm text-slate-600">
            {app ? (
              <>
                <div className="mb-1">{lang === 'mr' ? 'नाव:' : 'Name: '} <span className="font-semibold">{app.applicantName}</span></div>
                <div>{lang === 'mr' ? app.docTypeMr : app.docTypeEn}</div>
                <div className="mt-1">{lang === 'mr' ? 'स्थिती:' : 'Status: '} <span className="font-semibold">{app.status}</span></div>
              </>
            ) : (
              <div>{lang === 'mr' ? 'अर्ज सापडला नाही.' : 'Application not found.'}</div>
            )}
          </div>
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
            {previewUrl ? (
              <iframe title="Scanned preview" src={previewUrl} className="h-72 w-full rounded-xl bg-white" />
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-slate-500">
                {lang === 'mr' ? 'फाईल निवडा' : 'Pick a file to preview'}
              </div>
            )}
          </div>
          {previewUrl ? (
            <a
              href={previewUrl}
              download={previewFileName || file?.name || 'scanned.pdf'}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 w-full"
            >
              <FileDown className="h-4 w-4" />
              {lang === 'mr' ? 'डाउनलोड प्रिव्ह्यू' : 'Download preview'}
            </a>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function AdminManageFormsPage({ lang, authToken }) {
  const [formsMap, setFormsMap] = useState({})
  const [viewFormId, setViewFormId] = useState(null)
  const [viewOpen, setViewOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!authToken) return
      try {
        const data = await adminGetForms({ token: authToken })
        if (cancelled) return
        const next = {}
        ;(data?.forms ?? []).forEach((f) => {
          next[f.docId] = { fileName: f.fileName, dataUrl: f.dataUrl }
        })
        setFormsMap(next)
      } catch {
        // fallback to local demo storage
        const local = readStorage(STORAGE.forms, {})
        if (cancelled) return
        setFormsMap(local ?? {})
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [authToken])

  const handleUpload = async (docId, f) => {
    if (!f) return
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया अॅडमिन लॉगिन करा.' : 'Please login as admin.')
      return
    }
    try {
      await adminUploadForm({ token: authToken, docId, file: f })
      toast.success(lang === 'mr' ? 'फॉर्म अपलोड झाला.' : 'Form uploaded.')
      // refetch to ensure latest PDF
      const data = await adminGetForms({ token: authToken })
      const next = {}
      ;(data?.forms ?? []).forEach((x) => {
        next[x.docId] = { fileName: x.fileName, dataUrl: x.dataUrl }
      })
      setFormsMap(next)
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'अपलोड अयशस्वी.' : 'Upload failed.'))
    }
  }

  const deleteForm = async (docId) => {
    if (!authToken) return
    try {
      await adminDeleteForm({ token: authToken, docId })
      const next = { ...formsMap }
      delete next[docId]
      setFormsMap(next)
      toast.success(lang === 'mr' ? 'फॉर्म डिलीट झाला.' : 'Form deleted.')
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'डिलीट अयशस्वी.' : 'Delete failed.'))
    }
  }

  const openView = (docId) => {
    setViewFormId(docId)
    setViewOpen(true)
  }

  const active = viewFormId ? formsMap?.[viewFormId] : null

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'अर्ज फॉर्म व्यवस्थापन' : 'Manage Application Forms'}</h2>
          <div className="mt-1 text-sm text-slate-600">
            {lang === 'mr' ? 'प्रत्येक डॉक्युमेंटसाठी PDF अपलोड/अपडेट करा.' : 'Upload/update a PDF for each document type.'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => toast.success(lang === 'mr' ? 'फाईल अपलोड/डिलीट केल्यानंतर सेव्ह होते.' : 'Saved automatically after upload/delete.')}
          className="rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          {lang === 'mr' ? 'सेव्ह करा' : 'Save Changes'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {DOCS.map((d) => {
          const entry = formsMap?.[d.id]
          return (
            <div key={d.id} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? d.docTypeMr : d.docTypeEn}</div>
                  <div className="mt-1 text-xs text-slate-600">{lang === 'mr' ? d.formTitleMr : d.formTitleEn}</div>
                </div>
                <div className="text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-full ring-1 ring-blue-100">
                  {entry ? (lang === 'mr' ? 'अपलोड झाले' : 'Uploaded') : (lang === 'mr' ? 'अजून नाही' : 'Missing')}
                </div>
              </div>
              <div className="mt-4">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 ring-1 ring-blue-100 hover:bg-blue-100">
                  <FileUp className="h-4 w-4" />
                  {lang === 'mr' ? 'PDF अपलोड/बदला' : 'Upload/Replace PDF'}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => handleUpload(d.id, e.target.files?.[0])}
                  />
                </label>
              </div>
              <div className="mt-3 text-sm text-slate-700">
                {entry ? <span className="font-semibold">{entry.fileName}</span> : (lang === 'mr' ? 'फाईल निवडलेली नाही.' : 'No file chosen.')}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!entry?.dataUrl}
                  onClick={() => entry?.dataUrl && openView(d.id)}
                  className={[
                    'rounded-2xl px-4 py-2 text-sm font-semibold ring-1',
                    entry?.dataUrl ? 'bg-white text-slate-800 ring-slate-200 hover:bg-slate-50' : 'cursor-not-allowed bg-slate-100 text-slate-500 ring-slate-200',
                  ].join(' ')}
                >
                  {lang === 'mr' ? 'View' : 'View'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteForm(d.id)}
                  className="rounded-2xl px-4 py-2 text-sm font-semibold bg-white text-slate-800 ring-1 ring-red-200 hover:bg-red-50"
                >
                  {lang === 'mr' ? 'Delete' : 'Delete'}
                </button>
              </div>
              {entry?.dataUrl ? (
                <a
                  href={entry.dataUrl}
                  download={entry.fileName || 'application-form.pdf'}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-700 w-full"
                >
                  <FileDown className="h-4 w-4" />
                  {lang === 'mr' ? 'डाउनलोड' : 'Download'}
                </a>
              ) : null}
            </div>
          )
        })}
      </div>

      <Modal
        open={viewOpen}
        title={lang === 'mr' ? 'फॉर्म प्रिव्ह्यू' : 'Form Preview'}
        onClose={() => setViewOpen(false)}
      >
        {active?.dataUrl ? (
          <iframe
            title="Form preview"
            src={active.dataUrl}
            className="h-[70vh] w-full rounded-2xl border border-slate-200 bg-white"
          />
        ) : (
          <div className="text-sm text-slate-600">{lang === 'mr' ? 'फॉर्म उपलब्ध नाही.' : 'Form not available.'}</div>
        )}
      </Modal>
    </div>
  )
}

function AdminChatbotManagementPage({ lang, authToken }) {
  const [faqs, setFaqs] = useState([])
  const [qEn, setQEn] = useState('')
  const [aEn, setAEn] = useState('')
  const [qMr, setQMr] = useState('')
  const [aMr, setAMr] = useState('')
  const [loading, setLoading] = useState(false)

  const loadFaqs = async () => {
    try {
      const data = await fetchChatbotFaqs()
      setFaqs(data?.faqs ?? [])
    } catch {
      // fallback to demo
      const local = readStorage(STORAGE.faqs, null) ?? DEFAULT_FAQ
      setFaqs(Array.isArray(local) ? local : DEFAULT_FAQ)
    }
  }

  useEffect(() => {
    loadFaqs()
  }, [])

  const addFaq = async () => {
    if (!qEn.trim() || !aEn.trim() || !qMr.trim() || !aMr.trim()) {
      toast.error(lang === 'mr' ? 'सर्व फील्ड भरा.' : 'Fill all fields.')
      return
    }
    if (!authToken) {
      toast.error(lang === 'mr' ? 'कृपया अॅडमिन लॉगिन करा.' : 'Please login as admin.')
      return
    }
    setLoading(true)
    try {
      await adminCreateChatbotFaq({
        token: authToken,
        payload: {
          questionEN: qEn,
          answerEN: aEn,
          questionMR: qMr,
          answerMR: aMr,
        },
      })
      toast.success(lang === 'mr' ? 'FAQ जोडले.' : 'FAQ added.')
      setQEn('')
      setAEn('')
      setQMr('')
      setAMr('')
      await loadFaqs()
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'अपयश.' : 'Failed.'))
    } finally {
      setLoading(false)
    }
  }

  const remove = async (faqId) => {
    if (!authToken) return
    try {
      await adminDeleteChatbotFaq({ token: authToken, faqId })
      toast.success(lang === 'mr' ? 'FAQ डिलीट झाले.' : 'FAQ deleted.')
      await loadFaqs()
    } catch (err) {
      toast.error(err?.message || (lang === 'mr' ? 'डिलीट अयशस्वी.' : 'Delete failed.'))
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">{lang === 'mr' ? 'चॅटबॉट व्यवस्थापन' : 'Chatbot Management'}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'नवीन FAQ जोडा' : 'Add FAQ'}</div>
          <div className="mt-4 space-y-3">
            <input className="input" value={qEn} onChange={(e) => setQEn(e.target.value)} placeholder={lang === 'mr' ? 'प्रश्न (EN)' : 'Question (EN)'} />
            <textarea className="input min-h-[90px]" value={aEn} onChange={(e) => setAEn(e.target.value)} placeholder={lang === 'mr' ? 'उत्तर (EN)' : 'Answer (EN)'} />
            <input className="input" value={qMr} onChange={(e) => setQMr(e.target.value)} placeholder={lang === 'mr' ? 'प्रश्न (MR)' : 'Question (MR)'} />
            <textarea className="input min-h-[90px]" value={aMr} onChange={(e) => setAMr(e.target.value)} placeholder={lang === 'mr' ? 'उत्तर (MR)' : 'Answer (MR)'} />
            <button
              type="button"
              onClick={addFaq}
              disabled={loading}
              className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-70 disabled:hover:bg-blue-600"
            >
              {loading ? (lang === 'mr' ? 'जोडत आहे...' : 'Adding...') : lang === 'mr' ? 'जोडा' : 'Add'}
            </button>
          </div>
        </div>
        <div className="rounded-3xl bg-white p-6 ring-1 ring-slate-200">
          <div className="text-sm font-bold text-slate-900">{lang === 'mr' ? 'FAQ यादी' : 'FAQ List'}</div>
          <div className="mt-4 space-y-3">
            {faqs.map((f) => (
              <div key={f._id || f.id} className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{f.questionEN || f.qEn}</div>
                    <div className="mt-1 text-xs font-semibold text-slate-600">{f.questionMR || f.qMr}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(f._id || f.id)}
                    className="rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50"
                  >
                    {lang === 'mr' ? 'डिलीट' : 'Delete'}
                  </button>
                </div>
                <div className="mt-2 text-sm text-slate-700">
                  {lang === 'mr' ? f.answerMR || f.aMr : f.answerEN || f.aEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function NotFoundPage({ lang }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200">
        <div className="text-lg font-bold text-slate-900">{lang === 'mr' ? 'पेज सापडले नाही.' : 'Page not found.'}</div>
        <div className="mt-2 text-sm text-slate-600">{lang === 'mr' ? 'मुख्यपृष्ठावर जा.' : 'Go back to home.'}</div>
        <div className="mt-5">
          <Link to="/" className="rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700">
            {lang === 'mr' ? 'होम' : 'Home'}
          </Link>
        </div>
      </div>
    </div>
  )
}

function withInputClass() {
  // Tailwind v4 generates classes on usage. We also need a baseline input style.
  // These are used by className="input" below.
  return 'input'
}

function ensureGlobalInputStyles() {
  // no-op: styles are injected via index.css via tailwind base; input class is defined via @layer in App render.
  return withInputClass()
}

function AppMain() {
  const [lang, setLang] = useState(() => readStorage('egpm_lang', 'en'))
  const [session, setSession] = useState(() => readStorage(STORAGE.session, null))
  const [authTokenState, setAuthTokenState] = useState(() => readStorage(STORAGE.authToken, null))

  useEffect(() => {
    writeStorage('egpm_lang', lang)
  }, [lang])

  useEffect(() => {
    if (!readStorage(STORAGE.faqs, null)) writeStorage(STORAGE.faqs, DEFAULT_FAQ)
  }, [])

  const onLogout = () => {
    writeStorage(STORAGE.session, null)
    writeStorage(STORAGE.authToken, null)
    setSession(null)
    setAuthTokenState(null)
    toast.success(lang === 'mr' ? 'लॉगआउट झाले.' : 'Logged out.')
  }

  const onLogin = ({ session: nextSession, token } = {}) => {
    if (nextSession) {
      writeStorage(STORAGE.session, nextSession)
      setSession(nextSession)
    }
    if (token) {
      writeStorage(STORAGE.authToken, token)
      setAuthTokenState(token)
    }
  }

  return (
    <AppShell lang={lang} setLang={setLang} session={session} onLogout={onLogout}>
      <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
      <style>{`
        .input{
          width:100%;
          border-radius:14px;
          padding:12px 14px;
          border:1px solid rgb(231 229 228);
          background:white;
          font-size:14px;
          outline:none;
          box-shadow: none;
        }
        .input:focus{
          border-color: rgb(234 88 12);
          box-shadow: 0 0 0 3px rgba(234,88,12,0.18);
        }
      `}</style>

      <Routes>
        <Route path="/" element={<HomePage lang={lang} />} />
        <Route path="/about" element={<AboutPage lang={lang} />} />
        <Route path="/services" element={<ServicesPage lang={lang} />} />
        <Route path="/track" element={<TrackApplicationPage lang={lang} />} />
        <Route path="/chatbot" element={<ChatbotPage lang={lang} />} />
        <Route path="/register" element={<RegisterPage lang={lang} />} />
        <Route
          path="/login"
          element={<LoginPage lang={lang} onLogin={onLogin} />}
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage lang={lang} />} />

        <Route
          path="/user/dashboard"
          element={
            <RequireRole session={session} allowed={['user']}>
              <UserDashboard lang={lang} session={session} authToken={authTokenState} />
            </RequireRole>
          }
        />
        <Route
          path="/user/apply"
          element={
            <RequireRole session={session} allowed={['user']}>
              <ApplyDocumentFlow lang={lang} session={session} authToken={authTokenState} />
              <FloatingChatWidget lang={lang} />
            </RequireRole>
          }
        />

        {/* Admin module */}
        <Route
          path="/admin/dashboard"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminDashboardPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/requests"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminRequestsPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/verify"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <div className="rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-200 text-sm text-slate-600">
                  {lang === 'mr' ? 'टेबलमधून अर्ज निवडा.' : 'Select an application from the table.'}
                </div>
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/verify/:applicationId"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminVerifyPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/token"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminTokenPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/status"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminUpdateStatusPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/scanned"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminScannedCopyPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/forms"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminManageFormsPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />
        <Route
          path="/admin/chatbot"
          element={
            <RequireRole session={session} allowed={['admin']}>
              <AdminLayout lang={lang} session={session} onLogout={onLogout} authToken={authTokenState}>
                <AdminChatbotManagementPage lang={lang} authToken={authTokenState} />
              </AdminLayout>
            </RequireRole>
          }
        />

        <Route path="*" element={<NotFoundPage lang={lang} />} />
      </Routes>

      <FloatingChatWidget lang={lang} />
    </AppShell>
  )
}

export default function App() {
  ensureGlobalInputStyles()
  return (
    <BrowserRouter>
      <AppMain />
    </BrowserRouter>
  )
}
