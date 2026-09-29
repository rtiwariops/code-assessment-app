import { NextResponse } from 'next/server'
import { createProblem, listProblems, deleteProblem } from '@/lib/problems'

function isManager(request: Request): boolean {
  const cookie = request.headers.get('cookie') || ''
  const m = cookie.match(/(?:^|;\s*)mgr=([^;]+)/)
  const val = m ? decodeURIComponent(m[1]) : null
  return !!process.env.MANAGER_PASSWORD && val === process.env.MANAGER_PASSWORD
}

export async function GET(request: Request) {
  if (!isManager(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    return NextResponse.json({ problems: await listProblems() })
  } catch (e) {
    console.error('list problems error', e)
    return NextResponse.json({ error: 'Failed to list problems' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!isManager(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await request.json()
    const { title, prompt, difficulty, languages, templates, accessCode } = body
    if (!title || !prompt || !Array.isArray(languages) || languages.length === 0) {
      return NextResponse.json({ error: 'title, prompt, and at least one language are required' }, { status: 400 })
    }
    const problem = await createProblem({
      title,
      prompt,
      difficulty: difficulty || 'medium',
      languages,
      templates: templates || {},
      accessCode,
    })
    return NextResponse.json({ problem })
  } catch (e) {
    console.error('create problem error', e)
    return NextResponse.json({ error: 'Failed to create problem' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  if (!isManager(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const id = new URL(request.url).searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  try {
    await deleteProblem(id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('delete problem error', e)
    return NextResponse.json({ error: 'Failed to delete problem' }, { status: 500 })
  }
}
