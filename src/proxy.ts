import { NextRequest, NextResponse } from 'next/server'

// Restrict the whole site to an IP allowlist.
// Override with the ALLOWED_IPS env var (comma-separated) in Vercel to change it without a code edit.
const DEFAULT_ALLOWED_IPS = ['66.219.242.251']

const allowedIps = (process.env.ALLOWED_IPS?.split(',') ?? DEFAULT_ALLOWED_IPS)
  .map((ip) => ip.trim())
  .filter(Boolean)

function clientIp(request: NextRequest): string {
  // On Vercel, x-real-ip / x-forwarded-for are set by the edge and cannot be spoofed by the client.
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''
}

export function proxy(request: NextRequest) {
  const ip = clientIp(request)
  if (allowedIps.includes(ip)) {
    return NextResponse.next()
  }
  return new NextResponse(`Forbidden (${ip || 'unknown IP'})`, {
    status: 403,
    headers: { 'x-ip-seen': ip, 'x-ip-allowlist-size': String(allowedIps.length) },
  })
}

export const config = {
  matcher: '/:path*',
}
