import { NextResponse } from 'next/server'

// Shared-password gate for the /manage area. On success, sets an httpOnly
// cookie holding the password (never exposed to client JS).
export async function POST(request: Request) {
  const { password } = await request.json().catch(() => ({ password: '' }))
  const expected = process.env.MANAGER_PASSWORD

  if (!expected) {
    return NextResponse.json({ ok: false, error: 'MANAGER_PASSWORD not configured' }, { status: 500 })
  }
  if (password !== expected) {
    return NextResponse.json({ ok: false, error: 'Incorrect password' }, { status: 401 })
  }

  const res = NextResponse.json({ ok: true })
  res.cookies.set('mgr', expected, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8, // 8 hours
  })
  return res
}
