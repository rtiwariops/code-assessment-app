import { NextResponse } from 'next/server'
import { resolveAccessCode } from '@/lib/problems'

// Candidate gate: resolve an access code to a problem (legacy codes -> "default").
export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get('code') || ''
  try {
    const result = await resolveAccessCode(code)
    return NextResponse.json(result)
  } catch (e) {
    console.error('resolve-code error', e)
    return NextResponse.json({ valid: false, problemId: null }, { status: 500 })
  }
}
