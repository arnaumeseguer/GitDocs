import { useEffect, useState } from 'react'
import {
  ApiError,
  errorCode,
  generateReadme,
  recoverReadme,
  type ErrorCode,
  type GeneratedReadme,
  type ReadmeResult,
  type RepositoryId,
} from './api'
import type { Model, ReadmeSettings } from './settings'

export type Progress = { step: 'reading' } | { step: 'recovering' } | { step: 'writing'; model: Model }

/** The README being generated, kept so that it can be recovered even after a reload. */
interface Pending {
  id: string
  requestedModel: Model
  startedAt: number
}

const STORAGE_KEY = 'gitdocs_pending'
const RETRY_MS = 3000
/** How many times in a row to insist: about 15 seconds and 2 minutes. */
const MAX_MISSING = 5
const MAX_OFFLINE = 40

function readPending(): Pending | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
  } catch {
    return null
  }
}

function writePending(pending: Pending | null) {
  try {
    if (pending) localStorage.setItem(STORAGE_KEY, JSON.stringify(pending))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Without storage it can still be recovered, as long as the page isn't reloaded.
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Asks for the README until it is ready, or until it's clear that it won't be. */
async function recover(
  id: string,
  maxOffline = MAX_OFFLINE,
  isStopped = () => false,
): Promise<GeneratedReadme> {
  let missing = 0
  let offline = 0
  while (!isStopped()) {
    try {
      const recovery = await recoverReadme(id)
      offline = 0
      if (recovery.status === 'done') return recovery
      missing = recovery.status === 'missing' ? missing + 1 : 0
      if (missing >= MAX_MISSING) throw new ApiError('connection_lost')
    } catch (error) {
      if (errorCode(error) === 'connection_lost' || ++offline >= maxOffline) throw error
    }
    await wait(RETRY_MS)
  }
  throw new ApiError('backend_unavailable')
}

/**
 * Generates READMEs outside the pages, so that changing page doesn't interrupt them.
 * `onFinish` is called with the README, or without it if there was an error.
 */
export function useGeneration(onFinish: (result?: ReadmeResult) => void) {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [error, setError] = useState<ErrorCode | null>(null)

  function succeed({ id: _, requestedModel, startedAt }: Pending, generated: GeneratedReadme) {
    const { readme, model, repository, languages } = generated
    writePending(null)
    setProgress(null)
    onFinish({
      readme,
      name: repository.full_name,
      createdAt: startedAt,
      generation: { model, requestedModel, repository, languages },
    })
  }

  function fail(reason: unknown, mayExist: boolean) {
    const code = errorCode(reason)
    // If the server stopped answering midway, reloading the page will try again.
    if (code !== 'backend_unavailable' || !mayExist) writePending(null)
    setProgress(null)
    setError(code)
    onFinish()
  }

  // The page was reloaded or closed while a README was being generated.
  useEffect(() => {
    const pending = readPending()
    if (!pending) return
    let stopped = false
    setProgress({ step: 'recovering' })
    recover(pending.id, MAX_OFFLINE, () => stopped).then(
      (generated) => !stopped && succeed(pending, generated),
      (reason) => !stopped && fail(reason, true),
    )
    return () => {
      stopped = true
    }
  }, [])

  async function start(repository: RepositoryId, settings: ReadmeSettings) {
    const pending = {
      id: crypto.randomUUID(),
      requestedModel: settings.model,
      startedAt: Date.now(),
    }
    let connected = false
    writePending(pending)
    setError(null)
    setProgress({ step: 'reading' })
    try {
      const generated = await generateReadme(pending.id, repository, settings, (model) => {
        connected = true
        setProgress({ step: 'writing', model })
      }).catch((reason) => {
        // Anything else is an answer from the server, not a lost connection.
        if (errorCode(reason) !== 'backend_unavailable') throw reason
        setProgress({ step: 'recovering' })
        // If the server never answered, it's probably down: don't insist as much.
        return recover(pending.id, connected ? MAX_OFFLINE : 2)
      })
      succeed(pending, generated)
    } catch (reason) {
      fail(reason, connected)
    }
  }

  return { progress, error, start, clearError: () => setError(null) }
}

export type Generation = ReturnType<typeof useGeneration>
