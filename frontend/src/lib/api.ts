import type { Model, ReadmeSettings } from './settings'

export interface RepositoryId {
  owner: string
  repo: string
}

export interface Repository {
  full_name: string
  description: string | null
  language: string | null
  stars: number
  forks: number
  watchers: number
  issues: number
}

export interface ReadmeResult {
  readme: string
  /** Name shown as the title: the repository or the opened file. */
  name: string
  createdAt: number
  /** Only for READMEs generated here, not for files opened from disk. */
  generation?: {
    model: Model
    requestedModel: Model
    repository: Repository
    languages: Record<string, number>
  }
}

/** READMEs a visitor can generate a day, and how many are left today. */
export interface Usage {
  limit: number
  remaining: number
}

/** What the backend sends when a README is ready. */
export interface GeneratedReadme {
  readme: string
  model: Model
  repository: Repository
  languages: Record<string, number>
}

type GenerationEvent =
  | { type: 'trying'; model: Model }
  | { type: 'error'; code: string }
  | ({ type: 'done' } & GeneratedReadme)

const errorCodes = [
  'repository_not_found',
  'github_rate_limit',
  'github_unavailable',
  'model_not_configured',
  'model_unavailable',
  'all_models_not_configured',
  'all_models_unavailable',
  'daily_limit',
  'connection_lost',
  'backend_unavailable',
] as const
export type ErrorCode = (typeof errorCodes)[number]

export class ApiError extends Error {
  readonly code: ErrorCode

  constructor(code: string) {
    super(code)
    this.code = errorCodes.find((known) => known === code) ?? 'backend_unavailable'
  }
}

export function errorCode(error: unknown): ErrorCode {
  return error instanceof ApiError ? error.code : 'backend_unavailable'
}

/** Accepts https://github.com/owner/repo, with or without extra path. */
export function parseGithubUrl(url: string): RepositoryId | null {
  const match = url
    .trim()
    .match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9_-]+)\/([A-Za-z0-9._-]+)/i)
  if (!match) return null
  const repo = match[2].replace(/\.git$/, '')
  return /[^.]/.test(repo) ? { owner: match[1], repo } : null
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, init)
  } catch {
    throw new ApiError('backend_unavailable')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(String(body?.detail))
  }
  return response
}

export async function fetchRepository({ owner, repo }: RepositoryId) {
  const response = await request(`/github/repo/${owner}/${repo}`)
  return (await response.json()) as Repository
}

export async function fetchUsage() {
  const response = await request('/api/usage')
  return (await response.json()) as Usage
}

/** A bit more than the 60 seconds each AI has to answer. */
const MAX_SILENCE_MS = 70_000

/** Asks for a README, reporting which AI is writing it. */
export async function generateReadme(
  id: string,
  { owner, repo }: RepositoryId,
  { model, fallback, ...settings }: ReadmeSettings,
  onTrying: (model: Model) => void,
): Promise<GeneratedReadme> {
  // Some lost connections give no error: too much silence means it is lost.
  const controller = new AbortController()
  let timer = setTimeout(() => controller.abort(), MAX_SILENCE_MS)

  const response = await request('/api/generate/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, owner, repo, model, fallback, settings }),
    signal: controller.signal,
  })

  try {
    for await (const event of readEvents(response)) {
      clearTimeout(timer)
      if (event.type === 'error') throw new ApiError(event.code)
      if (event.type === 'done') return event
      onTrying(event.model)
      timer = setTimeout(() => controller.abort(), MAX_SILENCE_MS)
    }
  } finally {
    clearTimeout(timer)
  }
  throw new ApiError('backend_unavailable')
}

type Recovery = { status: 'in_progress' | 'missing' } | ({ status: 'done' } & GeneratedReadme)

/** Asks for a README whose connection was lost. */
export async function recoverReadme(id: string) {
  const response = await request(`/api/generations/${id}`)
  return (await response.json()) as Recovery
}

/** Reads server-sent events: "data: {json}" blocks separated by a blank line. */
async function* readEvents(response: Response): AsyncGenerator<GenerationEvent> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) return
    buffer += value
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop()!
    for (const block of blocks) yield JSON.parse(block.slice('data: '.length))
  }
}
