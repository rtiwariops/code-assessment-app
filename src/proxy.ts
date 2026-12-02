import { NextRequest, NextResponse } from 'next/server'

// Restrict the whole site to an IPv4 allowlist (single IPs or CIDR ranges).
// Override with the ALLOWED_IPS env var (comma-separated) in Vercel to change it without a code edit.
// Owner's ISP egresses through a small NAT pool (seen: 66.219.242.248-.251), hence a range.
const DEFAULT_ALLOWED = ['66.219.242.248/29']

const allowed = (process.env.ALLOWED_IPS?.split(',') ?? DEFAULT_ALLOWED)
  .map((entry) => entry.trim())
  .filter(Boolean)

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  let n = 0
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p) || Number(p) > 255) return null
    n = n * 256 + Number(p)
  }
  return n
}

function matches(ip: string, entry: string): boolean {
  const [base, bitsStr] = entry.split('/')
  const ipInt = ipv4ToInt(ip)
  const baseInt = ipv4ToInt(base)
  if (ipInt === null || baseInt === null) return ip === entry
  const bits = bitsStr === undefined ? 32 : Number(bitsStr)
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) return false
  const size = 2 ** (32 - bits)
  return Math.floor(ipInt / size) === Math.floor(baseInt / size)
}

function clientIp(request: NextRequest): string {
  // On Vercel, x-real-ip / x-forwarded-for are set by the edge and cannot be spoofed by the client.
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? ''
}

export function proxy(request: NextRequest) {
  const ip = clientIp(request)
  if (allowed.some((entry) => matches(ip, entry))) {
    return NextResponse.next()
  }
  return new NextResponse(`Forbidden (${ip || 'unknown IP'})`, { status: 403 })
}

export const config = {
  matcher: '/:path*',
}
