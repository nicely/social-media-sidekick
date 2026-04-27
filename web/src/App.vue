<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { apiGet, apiPost, type PageRecord, type PostRecord, type TokenRecord } from './api';

type NavPage = 'dashboard' | 'settings';
type PlatformFilter = 'all' | 'facebook' | 'instagram' | 'tiktok';

const pages = ref<PageRecord[]>([]);
const tokens = ref<TokenRecord[]>([]);
const posts = ref<PostRecord[]>([]);
const selectedPageId = ref<number | undefined>();
const activePage = ref<NavPage>('dashboard');
const platformFilter = ref<PlatformFilter>('all');
const limit = ref(10);
const tokenValue = ref('');
const loading = ref(false);
const message = ref('');
const error = ref('');

const selectedPageName = computed(() => pages.value.find((page) => page.id === selectedPageId.value)?.name ?? 'selected page');
const platformTabs: Array<{ key: PlatformFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
];

const connectedPages = computed(() => pages.value.map((page) => {
  const pageToken = tokens.value.find((token) => token.page_id === page.id && token.token_type === 'page');
  return {
    ...page,
    platform: platformName(page.platform_id),
    tokenStatus: pageToken ? tokenStatus(pageToken) : 'Missing page token',
    tokenName: pageToken?.name ?? '',
  };
}));

const filteredPages = computed(() => {
  if (platformFilter.value === 'all') return connectedPages.value;
  return connectedPages.value.filter((page) => page.platform.toLowerCase() === platformFilter.value);
});

const savedTokens = computed(() => tokens.value.map((token) => ({
  ...token,
  typeLabel: token.token_type === 'page' ? 'Page token' : 'User token',
  expiresLabel: tokenExpiryLabel(token),
  expired: token.status === 'expired' || isTokenExpired(token),
  statusLabel: token.status === 'unknown' && isTokenExpired(token) ? 'expired' : token.status,
  scopesLabel: parseScopes(token).join(', ') || 'None saved',
  checkedLabel: token.last_checked_at ? new Date(token.last_checked_at).toLocaleString() : 'Never checked',
})));

onMounted(() => {
  void refreshAll();
});

async function refreshAll(): Promise<void> {
  await withStatus('Loaded saved data.', async () => {
    const [pagesResponse, tokensResponse] = await Promise.all([
      apiGet<{ pages: PageRecord[] }>('/api/pages'),
      apiGet<{ tokens: TokenRecord[] }>('/api/tokens'),
    ]);
    pages.value = pagesResponse.pages;
    tokens.value = tokensResponse.tokens;
    selectedPageId.value ??= pages.value[0]?.id;
  });
}

function showPageTools(): void {
  activePage.value = 'settings';
}

async function setupAccount(): Promise<void> {
  await withStatus('Account setup complete.', async () => {
    await apiPost('/api/accounts/setup', {
      tokenValue: tokenValue.value,
    });
    tokenValue.value = '';
    await refreshAll();
  });
}

function platformName(platformId: number): string {
  if (platformId === 1) return 'Facebook';
  if (platformId === 2) return 'Instagram';
  if (platformId === 3) return 'TikTok';
  return `Platform ${platformId}`;
}

function tokenStatus(token: TokenRecord): string {
  if (token.status === 'expired') return 'Expired';
  if (token.status === 'invalid') return 'Invalid';
  if (!token.expires_at) return 'Connected';
  const expiresAt = new Date(token.expires_at);
  if (Number.isNaN(expiresAt.getTime())) return 'Connected';
  return expiresAt.getTime() > Date.now() ? `Connected until ${expiresAt.toLocaleDateString()}` : 'Expired';
}

function isTokenExpired(token: TokenRecord): boolean {
  if (!token.expires_at) return false;
  const expiresAt = new Date(token.expires_at);
  return !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() <= Date.now();
}

function tokenExpiryLabel(token: TokenRecord): string {
  if (!token.expires_at) return 'No expiration saved';
  const expiresAt = new Date(token.expires_at);
  if (Number.isNaN(expiresAt.getTime())) return token.expires_at;
  return isTokenExpired(token) ? `Expired ${expiresAt.toLocaleDateString()}` : `Expires ${expiresAt.toLocaleDateString()}`;
}

function parseScopes(token: TokenRecord): string[] {
  if (!token.scopes_json) return [];
  try {
    const parsed = JSON.parse(token.scopes_json) as unknown;
    return Array.isArray(parsed) ? parsed.filter((scope): scope is string => typeof scope === 'string') : [];
  } catch {
    return [];
  }
}

async function loadLatestPosts(): Promise<void> {
  if (!selectedPageId.value) {
    error.value = 'Select a saved page first.';
    return;
  }
  await withStatus(`Loaded latest posts for ${selectedPageName.value}.`, async () => {
    const response = await apiGet<{ posts: PostRecord[] }>(`/api/pages/${selectedPageId.value}/posts?platform=facebook&limit=${limit.value}`);
    posts.value = response.posts;
  });
}

async function withStatus(successMessage: string, action: () => Promise<void>): Promise<void> {
  loading.value = true;
  error.value = '';
  message.value = '';
  try {
    await action();
    message.value = successMessage;
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : String(caught);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <h1 class="title is-5 has-text-white">Social Sidekick</h1>
      <button class="button is-fullwidth mb-2" :class="{ 'is-primary': activePage === 'dashboard' }" @click="activePage = 'dashboard'">Dashboard</button>
      <button class="button is-fullwidth" :class="{ 'is-primary': activePage === 'settings' }" @click="activePage = 'settings'">Settings</button>
    </aside>

    <main class="main-content">
      <div class="level">
        <div>
          <h2 class="title">{{ activePage === 'dashboard' ? 'Dashboard' : 'Settings' }}</h2>
          <p class="subtitle">Manage connected pages and saved access tokens.</p>
        </div>
        <button class="button is-light" :class="{ 'is-loading': loading }" @click="refreshAll">Refresh</button>
      </div>

      <div v-if="message" class="notification is-success is-light">{{ message }}</div>
      <div v-if="error" class="notification is-danger is-light">{{ error }}</div>

      <section v-if="activePage === 'dashboard'">
        <div class="level is-align-items-flex-start">
          <div class="level-left">
            <button class="button is-link mr-4" @click="showPageTools">Page</button>
            <div class="tabs is-toggle">
              <ul>
                <li v-for="tab in platformTabs" :key="tab.key" :class="{ 'is-active': platformFilter === tab.key }">
                  <a @click="platformFilter = tab.key">{{ tab.label }}</a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div class="box">
          <h3 class="title is-4">Connected Pages</h3>
          <table class="table is-fullwidth is-striped is-hoverable">
            <thead>
              <tr>
                <th>ID</th>
                <th>Page</th>
                <th>Platform</th>
                <th>External ID</th>
                <th>Access Token Status</th>
                <th>Token</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="page in filteredPages" :key="page.id">
                <td>{{ page.id }}</td>
                <td>{{ page.name }}</td>
                <td>{{ page.platform }}</td>
                <td>{{ page.external_id }}</td>
                <td>
                  <span class="tag" :class="page.tokenStatus === 'Missing page token' || page.tokenStatus === 'Expired' ? 'is-danger' : 'is-success'">
                    {{ page.tokenStatus }}
                  </span>
                </td>
                <td>{{ page.tokenName || 'None' }}</td>
              </tr>
              <tr v-if="filteredPages.length === 0">
                <td colspan="6" class="has-text-grey">No pages for this filter.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="box">
          <h3 class="title is-4">Latest Posts</h3>
          <div class="columns is-vcentered">
            <div class="column">
              <label class="label">Page</label>
              <div class="select is-fullwidth">
                <select v-model.number="selectedPageId">
                  <option v-for="page in pages" :key="page.id" :value="page.id">{{ page.name }}</option>
                </select>
              </div>
            </div>
            <div class="column is-one-quarter">
              <label class="label">Limit</label>
              <input v-model.number="limit" class="input" type="number" min="1" />
            </div>
            <div class="column is-one-quarter">
              <label class="label">&nbsp;</label>
              <button class="button is-info is-fullwidth" :disabled="!selectedPageId || loading" :class="{ 'is-loading': loading }" @click="loadLatestPosts">Load Posts</button>
            </div>
          </div>

          <table class="table is-fullwidth is-striped">
            <thead>
              <tr><th>Published</th><th>Content</th><th>Likes</th><th>Comments</th></tr>
            </thead>
            <tbody>
              <tr v-for="post in posts" :key="post.id">
                <td>{{ post.published_at ?? '' }}</td>
                <td>{{ post.content ?? post.external_id }}</td>
                <td>{{ post.like_count ?? '' }}</td>
                <td>{{ post.comment_count ?? '' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section v-else>
        <div class="settings-row">
          <div class="settings-copy">
            <h3 class="title is-4">Setup Account</h3>
            <p class="content">Paste an access token once. The system will inspect the token, infer the supported platform, save the token, and add the pages/accounts it can access.</p>
          </div>
          <div class="settings-content">
            <div class="box mb-0">
              <div class="field">
                <label class="label">Access token</label>
                <div class="control">
                  <textarea v-model="tokenValue" class="textarea" rows="4" placeholder="Paste token"></textarea>
                </div>
                <p class="help">Currently supports Facebook/Meta user tokens. Instagram and TikTok can be added behind the same setup flow.</p>
              </div>
              <button class="button is-primary" :disabled="!tokenValue || loading" :class="{ 'is-loading': loading }" @click="setupAccount">Setup Account</button>
            </div>
          </div>
        </div>

        <div class="settings-row">
          <div class="settings-copy">
            <h3 class="title is-4">Saved Tokens</h3>
            <p class="content">Review saved token metadata. Raw token values are never shown.</p>
          </div>
          <div class="settings-content">
            <div class="box mb-0">
              <h3 class="title is-4">Tokens</h3>
              <table class="table is-fullwidth is-striped">
                <thead>
                  <tr><th>ID</th><th>Type</th><th>Name</th><th>Subject</th><th>Page ID</th><th>Expiration</th><th>Status</th><th>Last Checked</th><th>Scopes</th></tr>
                </thead>
                <tbody>
                  <tr v-for="token in savedTokens" :key="token.id">
                    <td>{{ token.id }}</td>
                    <td>{{ token.typeLabel }}</td>
                    <td>{{ token.name }}</td>
                    <td>{{ token.subject_external_id ?? '' }}</td>
                    <td>{{ token.page_id ?? '' }}</td>
                    <td>{{ token.expiresLabel }}</td>
                    <td>
                      <span class="tag" :class="token.expired ? 'is-danger' : 'is-success'">
                        {{ token.expired ? 'Expired' : token.statusLabel }}
                      </span>
                    </td>
                    <td>{{ token.checkedLabel }}</td>
                    <td>{{ token.scopesLabel }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  min-height: 100vh;
  background: #f5f7fb;
}

.sidebar {
  width: 220px;
  flex: 0 0 220px;
  padding: 1.5rem 1rem;
  background: #1f2937;
}

.main-content {
  flex: 1;
  padding: 2rem;
  overflow-x: auto;
}

.settings-row {
  display: grid;
  grid-template-columns: minmax(220px, 320px) minmax(0, 1fr);
  gap: 2rem;
  padding: 1.5rem 0;
  border-top: 1px solid #e5e7eb;
}

.settings-row:first-child {
  border-top: 0;
  padding-top: 0;
}

.settings-copy .content {
  color: #6b7280;
}

@media (max-width: 900px) {
  .settings-row {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
}
</style>
