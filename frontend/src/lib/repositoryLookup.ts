import { ApiError, fetchRepository, type Repository, type RepositoryId } from './api'

interface Lookup {
  id: RepositoryId
  request: Promise<Repository>
  /** Filled in when GitHub answers. */
  repository?: Repository
}

/** The last repository asked for. It lives outside the pages, so changing page keeps it. */
let last: Lookup | null = null

function isSameRepository(a: RepositoryId, b: RepositoryId) {
  // GitHub ignores upper and lower case in names.
  return (
    a.owner.toLowerCase() === b.owner.toLowerCase() && a.repo.toLowerCase() === b.repo.toLowerCase()
  )
}

/** The repository already received, if it is the same one as last time. */
export function knownRepository(id: RepositoryId): Repository | undefined {
  return last && isSameRepository(last.id, id) ? last.repository : undefined
}

/** Calls GitHub only if the repository is not the same one as last time. */
export function lookUpRepository(id: RepositoryId): Promise<Repository> {
  if (last && isSameRepository(last.id, id)) return last.request

  const lookup: Lookup = { id, request: fetchRepository(id) }
  last = lookup
  lookup.request.then(
    (repository) => {
      lookup.repository = repository
    },
    (error) => {
      // A repository that doesn't exist is remembered too. If GitHub or the
      // backend failed, forget it so that it can be tried again.
      const missing = error instanceof ApiError && error.code === 'repository_not_found'
      if (!missing && last === lookup) last = null
    },
  )
  return lookup.request
}
