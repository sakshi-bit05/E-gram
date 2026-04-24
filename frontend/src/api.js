const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

function getToken() {
  try {
    return window.localStorage.getItem('egpm_auth_token')
  } catch {
    return null
  }
}

async function apiFetch(path, { method = 'GET', body, token, headers } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(headers || {}),
      ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  })

  // Try JSON first
  const contentType = res.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const msg = data?.error || 'Request failed'
      throw new Error(msg)
    }
    return data
  }

  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`)
  }
  return res.text()
}

// Auth
export async function registerUser(payload) {
  return apiFetch('/api/auth/register', { method: 'POST', body: payload })
}

export async function loginUser(payload) {
  return apiFetch('/api/auth/login', { method: 'POST', body: payload })
}

export async function loginAdmin(payload) {
  return apiFetch('/api/admin/login', { method: 'POST', body: payload })
}

export async function requestPasswordResetOtp(payload) {
  return apiFetch('/api/auth/forgot-password/request', { method: 'POST', body: payload })
}

export async function resetPasswordWithOtp(payload) {
  return apiFetch('/api/auth/forgot-password/reset', { method: 'POST', body: payload })
}

// Public data
export async function fetchDocumentTypes() {
  return apiFetch('/api/document-types', { method: 'GET' })
}

export async function fetchApplicationForm(docId) {
  return apiFetch(`/api/forms/${encodeURIComponent(docId)}`, { method: 'GET' })
}

export async function trackToken(tokenId) {
  return apiFetch(`/api/tokens/${encodeURIComponent(tokenId)}`, { method: 'GET' })
}

export async function fetchChatbotFaqs() {
  return apiFetch('/api/chatbot/faqs', { method: 'GET' })
}

export async function answerChatbot(message, lang) {
  return apiFetch('/api/chatbot/answer', {
    method: 'POST',
    body: { message, lang },
  })
}

// User
export async function fetchMyApplications(token) {
  return apiFetch('/api/applications/me', { method: 'GET', token })
}

export async function submitApplication({ token, docId, formDownloaded, uploadedDocuments, files }) {
  const fd = new FormData()
  fd.append('formDownloaded', formDownloaded ? 'true' : 'false')
  fd.append('uploadedDocuments', JSON.stringify(uploadedDocuments))
  for (const f of files) fd.append('files', f)

  return apiFetch(`/api/applications/submit/${encodeURIComponent(docId)}`, {
    method: 'POST',
    token,
    body: fd,
  })
}

// Admin
export async function adminGetRequests({ token, status } = {}) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return apiFetch(`/api/admin/requests${qs}`, { method: 'GET', token })
}

export async function adminGetRequest({ token, applicationId } = {}) {
  return apiFetch(`/api/admin/requests/${encodeURIComponent(applicationId)}`, { method: 'GET', token })
}

export async function adminVerifyRequest({ token, applicationId, decision } = {}) {
  return apiFetch(`/api/admin/requests/${encodeURIComponent(applicationId)}/verify`, {
    method: 'POST',
    token,
    body: { decision },
  })
}

export async function adminGenerateToken({ token, applicationId } = {}) {
  return apiFetch('/api/admin/tokens/generate', {
    method: 'POST',
    token,
    body: { applicationId },
  })
}

export async function adminUpdateTokenStatus({ token, tokenId, status } = {}) {
  return apiFetch(`/api/admin/tokens/${encodeURIComponent(tokenId)}/status`, {
    method: 'POST',
    token,
    body: { status },
  })
}

export async function adminUploadScanned({ token, tokenId, file }) {
  const fd = new FormData()
  fd.append('tokenId', tokenId)
  fd.append('file', file)
  return apiFetch('/api/admin/scanned-documents/upload', {
    method: 'POST',
    token,
    body: fd,
  })
}

export async function adminGetForms({ token }) {
  return apiFetch('/api/admin/forms', { method: 'GET', token })
}

export async function adminUploadForm({ token, docId, file }) {
  const fd = new FormData()
  fd.append('file', file)
  return apiFetch(`/api/admin/forms/${encodeURIComponent(docId)}`, {
    method: 'POST',
    token,
    body: fd,
  })
}

export async function adminDeleteForm({ token, docId }) {
  return apiFetch(`/api/admin/forms/${encodeURIComponent(docId)}`, {
    method: 'DELETE',
    token,
  })
}

export async function adminCreateChatbotFaq({ token, payload } = {}) {
  return apiFetch('/api/chatbot/faqs', { method: 'POST', token, body: payload })
}

export async function adminDeleteChatbotFaq({ token, faqId } = {}) {
  return apiFetch(`/api/chatbot/faqs/${encodeURIComponent(faqId)}`, { method: 'DELETE', token })
}

export const authStorage = {
  getToken,
}

