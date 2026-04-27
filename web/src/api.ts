export type PageRecord = {
  id: number;
  platform_id: number;
  external_id: string;
  name: string;
  handle: string | null;
};

export type TokenRecord = {
  id: number;
  platform_id: number;
  page_id: number | null;
  token_type: 'page' | 'user';
  name: string;
  expires_at: string | null;
  status: string;
  subject_external_id: string | null;
  scopes_json: string | null;
  last_checked_at: string | null;
};

export type PostRecord = {
  id: number;
  external_id: string;
  published_at: string | null;
  author_name: string | null;
  content: string | null;
  comment_count: number | null;
  like_count: number | null;
};

export async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(path);
  return readResponse<T>(response);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return readResponse<T>(response);
}

async function readResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.error === 'string' ? body.error : `${response.status} ${response.statusText}`;
    throw new Error(message);
  }
  return body as T;
}
