import type { Place } from '../../types'
import { ApiError } from './errors'

// ------------------------------------------------------------------
// Mock data — IN-MEMORY ONLY.
// This is NOT a data protection mechanism.
// Passwords are stored as base64 (NOT a hash). No encryption.
// ------------------------------------------------------------------

/** Simple "hash": base64 of the plaintext. NOT cryptographic. */
function _hashPassword(password: string): string {
  return btoa(password)
}

/** Reverse "hash". For demo only. */
function _unhashPassword(hashed: string): string {
  return atob(hashed)
}

function _createUser(email: string, passwordHash: string, name?: string): { id: string; email: string; passwordHash: string; name?: string; createdAt: string } {
  return {
    id: crypto.randomUUID(),
    email,
    passwordHash,
    name,
    createdAt: new Date().toISOString(),
  }
}

let _users: { id: string; email: string; passwordHash: string; name?: string; createdAt: string }[] = []

/** Persist token map so it survives page reloads. */
const _TOKENS_KEY = 'mock:tokens:v1'

let _tokens: Record<string, string> = {} // token → userId

/** Load persisted tokens from localStorage, merge with in-memory. */
function _loadTokens(): void {
  try {
    const raw = localStorage.getItem(_TOKENS_KEY)
    if (raw) {
      _tokens = { ..._tokens, ...JSON.parse(raw) }
    }
  } catch { /* ignore */ }
}
_loadTokens()

/** Save _tokens to localStorage. */
function _saveTokens(): void {
  try {
    localStorage.setItem(_TOKENS_KEY, JSON.stringify(_tokens))
  } catch { /* ignore */ }
}

/** Persist users so they survive page reloads. */
const _USERS_KEY = 'mock:users:v1'

/** Load persisted users from localStorage. */
function _loadUsers(): void {
  try {
    const raw = localStorage.getItem(_USERS_KEY)
    if (raw) {
      _users = JSON.parse(raw)
    }
  } catch { /* ignore */ }
}
_loadUsers()

/** Save _users to localStorage. */
function _saveUsers(): void {
  try {
    localStorage.setItem(_USERS_KEY, JSON.stringify(_users))
  } catch { /* ignore */ }
}

/** Persist places so they survive page reloads. */
const _PLACES_KEY = 'mock:places:v1'

let _places: Place[] = []

/** Load persisted places from localStorage. */
function _loadPlaces(): void {
  try {
    const raw = localStorage.getItem(_PLACES_KEY)
    if (raw) {
      _places = JSON.parse(raw)
    }
  } catch { /* ignore */ }
}
_loadPlaces()

/** Save _places to localStorage. */
function _savePlaces(): void {
  try {
    localStorage.setItem(_PLACES_KEY, JSON.stringify(_places))
  } catch { /* ignore */ }
}

/** Seed demo user only if no users exist yet. */
function _seedDemo(): void {
  if (_users.length === 0) {
    const demo = _createUser('demo@hipster-map.local', _hashPassword('demo123456'), 'Демо')
    _users.push(demo)
    _saveUsers()
  }
}
_seedDemo()

/** Return only places belonging to the given userId */
function _placesForUser(userId: string): Place[] {
  return _places.filter((p) => p.userId === userId)
}

// ------------------------------------------------------------------
// Delay to simulate network latency
// ------------------------------------------------------------------

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Generate a random token string. */
function generateToken(): string {
  return crypto.randomUUID()
}

/** Get userId from the Authorization Bearer header value. Returns null if invalid. */
function getUserIdFromToken(authHeader?: string): string | null {
  if (!authHeader) return null
  const token = authHeader.replace(/^Bearer\s+/i, '')
  return _tokens[token] ?? null
}

// ------------------------------------------------------------------
// POST /auth/register
// ------------------------------------------------------------------

async function handleRegister(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const body = opts.json as { email: string; password: string; name?: string }
  if (!body?.email || !body?.password) {
    throw new ApiError(400, 'Email and password are required')
  }
  if ((body.password as string).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters')
  }

  const existing = _users.find((u) => u.email.toLowerCase() === body.email.toLowerCase())
  if (existing) {
    throw new ApiError(409, 'Пользователь с таким email уже существует')
  }

  const user = _createUser(body.email, _hashPassword(body.password), body.name)
  _users.push(user)
  _saveUsers()

  const token = generateToken()
  _tokens[token] = user.id
  _saveTokens()

  return {
    user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
    token,
  }
}

// ------------------------------------------------------------------
// POST /auth/login
// ------------------------------------------------------------------

async function handleLogin(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const body = opts.json as { email: string; password: string }
  if (!body?.email || !body?.password) {
    throw new ApiError(400, 'Email and password are required')
  }

  const user = _users.find((u) => u.email.toLowerCase() === body.email.toLowerCase())
  if (!user) {
    throw new ApiError(404, 'Пользователь не найден. Зарегистрируйтесь')
  }

  const plainPassword = _unhashPassword(user.passwordHash)
  if (plainPassword !== body.password) {
    throw new ApiError(401, 'Неверный пароль')
  }

  const token = generateToken()
  _tokens[token] = user.id
  _saveTokens()

  return {
    user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
    token,
  }
}

// ------------------------------------------------------------------
// GET /auth/me
// ------------------------------------------------------------------

async function handleAuthMe(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const userId = getUserIdFromToken(authHeader)
  if (!userId) {
    throw new ApiError(401, 'Unauthorized')
  }
  const user = _users.find((u) => u.id === userId)
  if (!user) {
    throw new ApiError(401, 'Unauthorized')
  }
  return { user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt } }
}

// ------------------------------------------------------------------
// POST /auth/logout
// ------------------------------------------------------------------

async function handleLogout(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const token = authHeader?.replace(/^Bearer\s+/i, '')
  if (token) {
    delete _tokens[token]
    _saveTokens()
  }
  return {}
}

// ------------------------------------------------------------------
// GET /places
// ------------------------------------------------------------------

async function handleGetPlaces(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const userId = getUserIdFromToken(authHeader)
  if (!userId) {
    throw new ApiError(401, 'Unauthorized')
  }
  return _placesForUser(userId)
}

// ------------------------------------------------------------------
// POST /places
// ------------------------------------------------------------------

async function handleCreatePlace(opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const userId = getUserIdFromToken(authHeader)
  if (!userId) {
    throw new ApiError(401, 'Unauthorized')
  }
  const body = opts.json as { name: string; note: string; lat: number; lng: number }
  const now = new Date().toISOString()
  const place: Place = {
    id: crypto.randomUUID(),
    userId,
    name: body.name,
    note: body.note,
    lat: body.lat,
    lng: body.lng,
    createdAt: now,
    updatedAt: now,
  }
  _places.push(place)
  _savePlaces()
  return place
}

// ------------------------------------------------------------------
// PATCH /places/:id
// ------------------------------------------------------------------

async function handleUpdatePlace(id: string, opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const tokenUserId = getUserIdFromToken(authHeader)
  if (!tokenUserId) {
    throw new ApiError(401, 'Unauthorized')
  }
  const idx = _places.findIndex((p) => p.id === id && p.userId === tokenUserId)
  if (idx === -1) {
    throw new ApiError(404, 'Place not found')
  }
  const data = opts.json as Partial<Place>
  _places[idx] = {
    ..._places[idx],
    ...data,
    updatedAt: new Date().toISOString(),
  }
  _savePlaces()
  return _places[idx]
}

// ------------------------------------------------------------------
// DELETE /places/:id
// ------------------------------------------------------------------

async function handleDeletePlace(id: string, opts: RequestInit & { json?: unknown }): Promise<unknown> {
  const authHeader = (opts.headers as Record<string, string>)?.Authorization
  const tokenUserId = getUserIdFromToken(authHeader)
  if (!tokenUserId) {
    throw new ApiError(401, 'Unauthorized')
  }
  const idx = _places.findIndex((p) => p.id === id && p.userId === tokenUserId)
  if (idx === -1) {
    throw new ApiError(404, 'Place not found')
  }
  _places.splice(idx, 1)
  _savePlaces()
  return undefined
}

// ------------------------------------------------------------------
// Router: match path + method to handler
// ------------------------------------------------------------------

export async function mockRequest<T>(
  path: string,
  opts: RequestInit & { json?: unknown } = {},
): Promise<T> {
  await delay(200)

  const method = (opts.method ?? 'GET').toUpperCase()
  const urlPath = path.replace(/^\/api/, '')

  // POST /auth/register
  if (urlPath === '/auth/register' && method === 'POST') {
    return handleRegister(opts) as unknown as T
  }

  // POST /auth/login
  if (urlPath === '/auth/login' && method === 'POST') {
    return handleLogin(opts) as unknown as T
  }

  // GET /auth/me
  if (urlPath === '/auth/me' && method === 'GET') {
    return handleAuthMe(opts) as unknown as T
  }

  // POST /auth/logout
  if (urlPath === '/auth/logout' && method === 'POST') {
    return handleLogout(opts) as unknown as T
  }

  // GET /places
  if (urlPath === '/places' && method === 'GET') {
    return handleGetPlaces(opts) as unknown as T
  }

  // POST /places
  if (urlPath === '/places' && method === 'POST') {
    return handleCreatePlace(opts) as unknown as T
  }

  // PATCH /places/:id
  const updateMatch = urlPath.match(/^\/places\/(.+)$/)
  if (updateMatch && method === 'PATCH') {
    return handleUpdatePlace(updateMatch[1], opts) as unknown as T
  }

  // DELETE /places/:id
  if (updateMatch && method === 'DELETE') {
    return handleDeletePlace(updateMatch[1], opts) as unknown as T
  }

  // Fallback: 404
  throw new ApiError(404, `No mock route for ${method} ${urlPath}`)
}
