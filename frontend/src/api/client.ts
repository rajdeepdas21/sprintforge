// One place for JSON requests, bearer tokens, and readable API errors.
type ApiOptions = RequestInit & {
  token?: string
}

type ApiErrorBody = {
  message?: string
  details?: Array<{ message?: string }>
}

export class ApiError extends Error {
  public readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}
export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const { token, ...requestOptions } = options
  const headers = new Headers(requestOptions.headers)

  headers.set('Accept', 'application/json')

  if (requestOptions.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(path, {
    ...requestOptions,
    headers,
  })

  // A 204 response has no JSON body.
  if (response.status === 204) {
    return undefined as T
  }

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    // A protected API request returning 401 means this saved session is no
    // longer usable. Tell AuthProvider to return to sign-in instead of leaving
    // the user on a page that can only keep showing failed queries.
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('sprintforge:session-invalid'))
    }
    const body = data as ApiErrorBody | null
    const validationMessages = body?.details
      ?.map((detail) => detail.message)
      .filter((message): message is string => Boolean(message))
      .join(' ')

    throw new ApiError(
      validationMessages || body?.message || (response.status === 401
        ? 'The API rejected this sign-in. Sign out and sign in again; if it keeps happening, the API session configuration needs checking.'
        : `Request failed (${response.status})`),
      response.status,
    )
  }

  return data as T
}
