export type PlatformKey = 'facebook' | 'instagram';
export type TokenType = 'page' | 'user';

export type PlatformRecord = {
  id: number; key: PlatformKey; name: string; enabled: number;
  supports_post_search: number; supports_comment_export: number;
  created_at: string; updated_at: string;
};

export type PageRecord = {
  id: number; platform_id: number; external_id: string; name: string;
  handle: string | null; api_base_url: string | null; metadata_json: string | null;
  created_at: string; updated_at: string;
};

export type TokenRecord = {
  id: number; platform_id: number; page_id: number | null; token_type: TokenType;
  name: string; token_value: string; api_base_url: string | null; expires_at: string | null;
  status: string; subject_external_id: string | null; scopes_json: string | null;
  last_checked_at: string | null; metadata_json: string | null; created_at: string; updated_at: string;
};

export type PostRecord = {
  id: number; platform_id: number; page_id: number | null; external_id: string;
  url: string | null; author_external_id: string | null; author_name: string | null;
  content: string | null; media_type: string | null; published_at: string | null;
  like_count: number | null; comment_count: number | null; share_count: number | null;
  raw_json: string | null; created_at: string; updated_at: string;
};

export type CommentRecord = {
  id: number; platform_id: number; post_id: number; external_id: string;
  parent_external_id: string | null; author_external_id: string | null; author_name: string | null;
  message: string | null; like_count: number | null; published_at: string | null;
  raw_json: string | null; created_at: string; updated_at: string;
};

export type CommentExportRow = {
  platform: string; page_name: string | null; page_external_id: string | null;
  post_external_id: string; post_url: string | null; post_published_at: string | null;
  comment_external_id: string; parent_comment_external_id: string | null;
  author_external_id: string | null; author_name: string | null; message: string | null;
  like_count: number | null; comment_published_at: string | null; exported_at: string;
};
