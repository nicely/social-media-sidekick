import type Database from 'better-sqlite3';
import { NotFoundError, ValidationError } from '../core/errors';
import { nowIso } from '../core/time';
import type { PlatformComment, PlatformPost } from '../platforms/shared/types';
import type { CommentExportRow, CommentRecord, PageRecord, PlatformKey, PlatformRecord, PostRecord, TokenRecord, TokenType } from './types';

type AddPageInput = { platformId: number; externalId: string; name: string; handle?: string; apiBaseUrl?: string; metadata?: unknown };
type AddTokenInput = { platformId: number; pageId?: number; tokenType: TokenType; name: string; tokenValue: string; apiBaseUrl?: string; expiresAt?: string; status?: string; subjectExternalId?: string; scopes?: string[]; lastCheckedAt?: string; metadata?: unknown };

export class PlatformRepository {
  constructor(private readonly db: Database.Database) {}
  list(): PlatformRecord[] { return this.db.prepare('SELECT * FROM platforms ORDER BY name').all() as PlatformRecord[]; }
  findByKey(key: string): PlatformRecord | undefined { return this.db.prepare('SELECT * FROM platforms WHERE key = ?').get(key) as PlatformRecord | undefined; }
  requireByKey(key: string): PlatformRecord { const platform = this.findByKey(key); if (!platform) throw new NotFoundError(`Platform ${key}`); return platform; }
}

export class PageRepository {
  constructor(private readonly db: Database.Database) {}
  add(input: AddPageInput): PageRecord {
    const timestamp = nowIso();
    this.db.prepare(`INSERT INTO pages (platform_id, external_id, name, handle, api_base_url, metadata_json, created_at, updated_at)
      VALUES (@platformId, @externalId, @name, @handle, @apiBaseUrl, @metadataJson, @timestamp, @timestamp)
      ON CONFLICT(platform_id, external_id) DO UPDATE SET name = excluded.name, handle = excluded.handle,
      api_base_url = excluded.api_base_url, metadata_json = excluded.metadata_json, updated_at = excluded.updated_at`).run({
      platformId: input.platformId, externalId: input.externalId, name: input.name, handle: input.handle ?? null,
      apiBaseUrl: input.apiBaseUrl ?? null, metadataJson: input.metadata === undefined ? null : JSON.stringify(input.metadata), timestamp,
    });
    return this.requireByExternalId(input.platformId, input.externalId);
  }
  list(platformId?: number): PageRecord[] { return platformId ? this.db.prepare('SELECT * FROM pages WHERE platform_id = ? ORDER BY name').all(platformId) as PageRecord[] : this.db.prepare('SELECT * FROM pages ORDER BY name').all() as PageRecord[]; }
  findById(id: number): PageRecord | undefined { return this.db.prepare('SELECT * FROM pages WHERE id = ?').get(id) as PageRecord | undefined; }
  requireById(id: number): PageRecord { const page = this.findById(id); if (!page) throw new NotFoundError(`Page ${id}`); return page; }
  findByExternalId(platformId: number, externalId: string): PageRecord | undefined { return this.db.prepare('SELECT * FROM pages WHERE platform_id = ? AND external_id = ?').get(platformId, externalId) as PageRecord | undefined; }
  requireByExternalId(platformId: number, externalId: string): PageRecord { const page = this.findByExternalId(platformId, externalId); if (!page) throw new NotFoundError(`Page ${externalId}`); return page; }
}

export class TokenRepository {
  constructor(private readonly db: Database.Database) {}
  add(input: AddTokenInput): TokenRecord {
    if (!['page', 'user'].includes(input.tokenType)) throw new ValidationError('Token type must be either page or user.');
    const timestamp = nowIso();
    const result = this.db.prepare(`INSERT INTO tokens (platform_id, page_id, token_type, name, token_value, status, subject_external_id, scopes_json, api_base_url, expires_at, last_checked_at, metadata_json, created_at, updated_at)
      VALUES (@platformId, @pageId, @tokenType, @name, @tokenValue, @status, @subjectExternalId, @scopesJson, @apiBaseUrl, @expiresAt, @lastCheckedAt, @metadataJson, @timestamp, @timestamp)`).run({
      platformId: input.platformId, pageId: input.pageId ?? null, tokenType: input.tokenType, name: input.name,
      tokenValue: input.tokenValue, status: input.status ?? 'unknown', subjectExternalId: input.subjectExternalId ?? null,
      scopesJson: input.scopes === undefined ? null : JSON.stringify(input.scopes), apiBaseUrl: input.apiBaseUrl ?? null, expiresAt: input.expiresAt ?? null,
      lastCheckedAt: input.lastCheckedAt ?? null,
      metadataJson: input.metadata === undefined ? null : JSON.stringify(input.metadata), timestamp,
    });
    return this.requireById(Number(result.lastInsertRowid));
  }
  list(platformId?: number): TokenRecord[] { return platformId ? this.db.prepare('SELECT * FROM tokens WHERE platform_id = ? ORDER BY created_at DESC').all(platformId) as TokenRecord[] : this.db.prepare('SELECT * FROM tokens ORDER BY created_at DESC').all() as TokenRecord[]; }
  requireById(id: number): TokenRecord { const token = this.db.prepare('SELECT * FROM tokens WHERE id = ?').get(id) as TokenRecord | undefined; if (!token) throw new NotFoundError(`Token ${id}`); return token; }
  findLatestUserToken(platformId: number): TokenRecord | undefined { return this.db.prepare("SELECT * FROM tokens WHERE platform_id = ? AND token_type = 'user' AND page_id IS NULL ORDER BY created_at DESC LIMIT 1").get(platformId) as TokenRecord | undefined; }
  findUsable(platformId: number, pageId?: number): TokenRecord | undefined {
    if (pageId) {
      const pageToken = this.db.prepare('SELECT * FROM tokens WHERE platform_id = ? AND page_id = ? ORDER BY created_at DESC LIMIT 1').get(platformId, pageId) as TokenRecord | undefined;
      if (pageToken) return pageToken;
    }
    return this.db.prepare("SELECT * FROM tokens WHERE platform_id = ? AND page_id IS NULL ORDER BY token_type = 'user' DESC, created_at DESC LIMIT 1").get(platformId) as TokenRecord | undefined;
  }
}

export class PostRepository {
  constructor(private readonly db: Database.Database) {}
  upsert(platformId: number, pageId: number | null, post: PlatformPost): PostRecord {
    const timestamp = nowIso();
    this.db.prepare(`INSERT INTO posts (platform_id, page_id, external_id, url, author_external_id, author_name, content, media_type, published_at, like_count, comment_count, share_count, raw_json, created_at, updated_at)
      VALUES (@platformId, @pageId, @externalId, @url, @authorExternalId, @authorName, @content, @mediaType, @publishedAt, @likeCount, @commentCount, @shareCount, @rawJson, @timestamp, @timestamp)
      ON CONFLICT(platform_id, external_id) DO UPDATE SET page_id = excluded.page_id, url = excluded.url, author_external_id = excluded.author_external_id,
      author_name = excluded.author_name, content = excluded.content, media_type = excluded.media_type, published_at = excluded.published_at,
      like_count = excluded.like_count, comment_count = excluded.comment_count, share_count = excluded.share_count, raw_json = excluded.raw_json, updated_at = excluded.updated_at`).run({
      platformId, pageId, externalId: post.externalId, url: post.url ?? null, authorExternalId: post.authorExternalId ?? null,
      authorName: post.authorName ?? null, content: post.content ?? null, mediaType: post.mediaType ?? null, publishedAt: post.publishedAt ?? null,
      likeCount: post.likeCount ?? null, commentCount: post.commentCount ?? null, shareCount: post.shareCount ?? null,
      rawJson: post.raw === undefined ? null : JSON.stringify(post.raw), timestamp,
    });
    return this.requireByExternalId(platformId, post.externalId);
  }
  upsertMany(platformId: number, pageId: number | null, posts: PlatformPost[]): PostRecord[] { return this.db.transaction((items: PlatformPost[]) => items.map((post) => this.upsert(platformId, pageId, post)))(posts) as PostRecord[]; }
  requireByExternalId(platformId: number, externalId: string): PostRecord { const post = this.db.prepare('SELECT * FROM posts WHERE platform_id = ? AND external_id = ?').get(platformId, externalId) as PostRecord | undefined; if (!post) throw new NotFoundError(`Post ${externalId}`); return post; }
  listByFilters(input: { platformId: number; pageId?: number; externalId?: string; since?: string; until?: string }): PostRecord[] {
    const conditions = ['platform_id = @platformId']; const params: Record<string, unknown> = { platformId: input.platformId };
    if (input.pageId) { conditions.push('page_id = @pageId'); params.pageId = input.pageId; }
    if (input.externalId) { conditions.push('external_id = @externalId'); params.externalId = input.externalId; }
    if (input.since) { conditions.push('(published_at IS NULL OR published_at >= @since)'); params.since = input.since; }
    if (input.until) { conditions.push('(published_at IS NULL OR published_at <= @until)'); params.until = input.until; }
    return this.db.prepare(`SELECT * FROM posts WHERE ${conditions.join(' AND ')} ORDER BY COALESCE(published_at, created_at) DESC`).all(params) as PostRecord[];
  }
}

export class CommentRepository {
  constructor(private readonly db: Database.Database) {}
  upsert(platformId: number, postId: number, comment: PlatformComment): CommentRecord {
    const timestamp = nowIso();
    this.db.prepare(`INSERT INTO comments (platform_id, post_id, external_id, parent_external_id, author_external_id, author_name, message, like_count, published_at, raw_json, created_at, updated_at)
      VALUES (@platformId, @postId, @externalId, @parentExternalId, @authorExternalId, @authorName, @message, @likeCount, @publishedAt, @rawJson, @timestamp, @timestamp)
      ON CONFLICT(platform_id, external_id) DO UPDATE SET post_id = excluded.post_id, parent_external_id = excluded.parent_external_id,
      author_external_id = excluded.author_external_id, author_name = excluded.author_name, message = excluded.message, like_count = excluded.like_count,
      published_at = excluded.published_at, raw_json = excluded.raw_json, updated_at = excluded.updated_at`).run({
      platformId, postId, externalId: comment.externalId, parentExternalId: comment.parentExternalId ?? null, authorExternalId: comment.authorExternalId ?? null,
      authorName: comment.authorName ?? null, message: comment.message ?? null, likeCount: comment.likeCount ?? null, publishedAt: comment.publishedAt ?? null,
      rawJson: comment.raw === undefined ? null : JSON.stringify(comment.raw), timestamp,
    });
    return this.db.prepare('SELECT * FROM comments WHERE platform_id = ? AND external_id = ?').get(platformId, comment.externalId) as CommentRecord;
  }
  upsertMany(platformId: number, postId: number, comments: PlatformComment[]): CommentRecord[] { return this.db.transaction((items: PlatformComment[]) => items.map((comment) => this.upsert(platformId, postId, comment)))(comments) as CommentRecord[]; }
  exportRows(input: { platformId: number; pageId?: number; postExternalId?: string; since?: string; until?: string }): CommentExportRow[] {
    const conditions = ['p.id = @platformId']; const params: Record<string, unknown> = { platformId: input.platformId, exportedAt: nowIso() };
    if (input.pageId) { conditions.push('po.page_id = @pageId'); params.pageId = input.pageId; }
    if (input.postExternalId) { conditions.push('po.external_id = @postExternalId'); params.postExternalId = input.postExternalId; }
    if (input.since) { conditions.push('(c.published_at IS NULL OR c.published_at >= @since)'); params.since = input.since; }
    if (input.until) { conditions.push('(c.published_at IS NULL OR c.published_at <= @until)'); params.until = input.until; }
    return this.db.prepare(`SELECT p.key AS platform, pg.name AS page_name, pg.external_id AS page_external_id, po.external_id AS post_external_id, po.url AS post_url,
      po.published_at AS post_published_at, c.external_id AS comment_external_id, c.parent_external_id AS parent_comment_external_id,
      c.author_external_id AS author_external_id, c.author_name AS author_name, c.message AS message, c.like_count AS like_count,
      c.published_at AS comment_published_at, @exportedAt AS exported_at FROM comments c JOIN platforms p ON p.id = c.platform_id
      JOIN posts po ON po.id = c.post_id LEFT JOIN pages pg ON pg.id = po.page_id WHERE ${conditions.join(' AND ')}
      ORDER BY COALESCE(c.published_at, c.created_at) DESC`).all(params) as CommentExportRow[];
  }
}

export type Repositories = { platforms: PlatformRepository; pages: PageRepository; tokens: TokenRepository; posts: PostRepository; comments: CommentRepository };
export function createRepositories(db: Database.Database): Repositories { return { platforms: new PlatformRepository(db), pages: new PageRepository(db), tokens: new TokenRepository(db), posts: new PostRepository(db), comments: new CommentRepository(db) }; }
export function assertPlatformKey(key: string): asserts key is PlatformKey { if (!['facebook', 'instagram'].includes(key)) throw new ValidationError(`Unsupported platform "${key}". Supported platforms: facebook, instagram.`); }
