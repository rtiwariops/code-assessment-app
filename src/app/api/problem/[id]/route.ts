import { NextResponse } from 'next/server'
import { getProblem } from '@/lib/problems'

// Public: the candidate editor fetches the problem it should show.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const problem = await getProblem(id)
  if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404 })
  // Return only what the candidate needs.
  return NextResponse.json({
    id: problem.id,
    title: problem.title,
    prompt: problem.prompt,
    difficulty: problem.difficulty,
    languages: problem.languages,
    templates: problem.templates,
  })
}
