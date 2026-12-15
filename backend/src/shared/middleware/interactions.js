import { createHmac, timingSafeEqual } from 'node:crypto'
import cookie from 'cookie'
import User from '../../modules/users/user.model.js'

const codes = { 400: 'VALIDATION_ERROR', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN',
  404: 'NOT_FOUND', 409: 'CONFLICT', 500: 'INTERNAL_ERROR' }

export function fail(status, message) {
  throw Object.assign(new Error(message), { status })
}

export function errors(error, req, res, next) {
  if (res.headersSent) return next(error)
  const status = error.code === 11000 ? 409 : codes[error.status] ? error.status : 500
  let message = error.message
  if (status === 500) message = 'Internal server error'
  if (status === 409) message = 'Conflicting request'
  if (error.type === 'entity.parse.failed') message = 'Invalid JSON'
  res.status(status).json({ error: { code: codes[status], message } })
}

export function validId(id) {
  return typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)
}

// Team 1 signs HS256 tokens with a userId claim.
function verify(token) {
  const secret = process.env.JWT_SECRET
  if (!secret) fail(500, 'Missing JWT secret')
  const [header, payload, signature] = token.split('.')
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) return null
  const expected = createHmac('sha256', secret).update(header + '.' + payload).digest('base64url')
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try {
    if (JSON.parse(Buffer.from(header, 'base64url')).alg !== 'HS256') return null
    const { userId, exp, nbf } = JSON.parse(Buffer.from(payload, 'base64url'))
    const now = Date.now() / 1000
    if (exp !== undefined && (!Number.isFinite(exp) || exp <= now)) return null
    if (nbf !== undefined && (!Number.isFinite(nbf) || nbf > now)) return null
    return validId(userId) ? userId : null
  } catch {
    return null
  }
}

export const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173'

export async function authenticate(req, res, next) {
  const token = cookie.parse(req.headers.cookie || '').token
  const header = req.get('authorization')
  if (token === undefined && header === undefined && req.method === 'GET') return next()
  const id = verify(token ?? header?.match(/^Bearer (\S+)$/i)?.[1] ?? '')
  if (!id) fail(401, 'Authentication required')
  req.user = await User.findById(id)
  if (!req.user) fail(401, 'Invalid session')
  if (token && req.method !== 'GET' && req.get('origin') !== clientOrigin) {
    fail(403, 'Untrusted request origin')
  }
  next()
}

export function checkId(req, res, next) {
  if (!validId(req.params.id)) fail(400, 'Invalid ObjectId')
  next()
}
