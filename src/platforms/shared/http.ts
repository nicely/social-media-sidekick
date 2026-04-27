import { ApiError } from '../../core/errors';

export type HttpRequestOptions = { token: string; query?: Record<string, string | number | undefined> };

export async function getJson<T>(baseUrl: string, requestPath: string, options: HttpRequestOptions): Promise<T> {
  const url = new URL(requestPath, ensureTrailingSlash(baseUrl));
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${options.token}`,
        'X-API-Key': options.token,
      },
    });
  } catch (error) {
    throw new ApiError(`API request failed: ${(error as Error).message}`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new ApiError(`API request failed with ${response.status} ${response.statusText}${body ? `: ${body}` : ''}`);
  }

  return (await response.json()) as T;
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}
