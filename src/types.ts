/**
 * Internal user type — reflects Supabase Auth user with optional name from user_metadata.
 */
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

export type AuthState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'authenticated'; user: User; token: string }
  | { status: 'unauthenticated' }
  | { status: 'conflict'; message: string }
