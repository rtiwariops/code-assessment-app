import { DeleteObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3'
import { s3Client, BUCKET_NAME, uploadToS3, getFromS3 } from './s3'

export interface Problem {
  id: string
  title: string
  prompt: string
  difficulty: 'easy' | 'medium' | 'hard'
  languages: string[]
  templates: Record<string, string>
  accessCode: string
  createdAt: string
}

// Legacy shared codes keep working and serve the built-in default problem.
const LEGACY_CODES = ['HIRE2024', 'MAXHIRE', 'CODETEST', 'ASSESS123']

function genCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no ambiguous 0/O/1/I
  let out = ''
  for (let i = 0; i < 7; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export async function createProblem(input: {
  title: string
  prompt: string
  difficulty: Problem['difficulty']
  languages: string[]
  templates: Record<string, string>
  accessCode?: string
}): Promise<Problem> {
  const id = crypto.randomUUID()
  const accessCode = (input.accessCode?.trim().toUpperCase()) || genCode()
  const problem: Problem = {
    id,
    title: input.title,
    prompt: input.prompt,
    difficulty: input.difficulty,
    languages: input.languages,
    templates: input.templates || {},
    accessCode,
    createdAt: new Date().toISOString(),
  }
  await uploadToS3({
    key: `problems/${id}.json`,
    body: JSON.stringify(problem, null, 2),
    contentType: 'application/json',
  })
  await uploadToS3({
    key: `access-codes/${accessCode}.json`,
    body: JSON.stringify({ problemId: id }),
    contentType: 'application/json',
  })
  return problem
}

export async function getProblem(id: string): Promise<Problem | null> {
  const raw = await getFromS3(`problems/${id}.json`)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Problem
  } catch {
    return null
  }
}

export async function listProblems(): Promise<Problem[]> {
  const keys: string[] = []
  let ContinuationToken: string | undefined = undefined
  do {
    const res: any = await s3Client.send(new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: 'problems/',
      ContinuationToken,
    }))
    for (const obj of res.Contents || []) {
      if (obj.Key?.endsWith('.json')) keys.push(obj.Key)
    }
    ContinuationToken = res.IsTruncated ? res.NextContinuationToken : undefined
  } while (ContinuationToken)

  const problems = await Promise.all(keys.map(async (k) => {
    const raw = await getFromS3(k)
    try { return raw ? (JSON.parse(raw) as Problem) : null } catch { return null }
  }))
  return problems
    .filter((p): p is Problem => !!p)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

export async function deleteProblem(id: string): Promise<void> {
  const problem = await getProblem(id)
  await s3Client.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: `problems/${id}.json` }))
  if (problem?.accessCode) {
    await s3Client.send(new DeleteObjectCommand({
      Bucket: BUCKET_NAME, Key: `access-codes/${problem.accessCode}.json`,
    }))
  }
}

// Resolve a candidate access code to a problemId. Legacy codes -> "default".
export async function resolveAccessCode(code: string): Promise<{ valid: boolean; problemId: string | null }> {
  const norm = code.trim().toUpperCase()
  if (!norm) return { valid: false, problemId: null }
  if (LEGACY_CODES.includes(norm)) return { valid: true, problemId: 'default' }
  const raw = await getFromS3(`access-codes/${norm}.json`)
  if (!raw) return { valid: false, problemId: null }
  try {
    const { problemId } = JSON.parse(raw)
    return { valid: true, problemId }
  } catch {
    return { valid: false, problemId: null }
  }
}
