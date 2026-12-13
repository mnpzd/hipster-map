export type User = {
  id: string
  email: string
  name?: string
  createdAt: string
}

export type Place = {
  id: string
  userId: string
  name: string
  note: string
  lat: number
  lng: number
  createdAt: string
  updatedAt: string
}

/**
 * Shape of a place stored in localStorage (v1 key).
 * Used for backwards-compatible migration from client-side IDs.
 */
export type LocalPlaceV1 = Omit<Place, 'userId'>

export type AuthState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'authenticated'; user: User; token: string }
  | { status: 'unauthenticated' }
  | { status: 'conflict'; message: string }
