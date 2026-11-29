<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import {
  Activity,
  Building2,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import { useTheme } from '@/composables/useTheme'
import { adminLogout } from '@/admin/api/adminApi'
import { loadAdminSession, useAdminSession } from '@/admin/composables/useAdminSession'
import AdminCommandPalette from '@/admin/components/AdminCommandPalette.vue'
import AdminToast from '@/admin/components/AdminToast.vue'
import '@/admin/admin.css'

const route = useRoute()
const { theme, toggleTheme } = useTheme()
const { session, can } = useAdminSession()

const collapsed = ref(false)
const mobileNavOpen = ref(false)
const cmdkOpen = ref(false)

const navGroups = computed(() => [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard', exact: true },
      { to: '/admin/leads', label: 'Leads Inbox', icon: Inbox, module: 'leads' },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/admin/pages', label: 'Pages & Blocks', icon: FileText, module: 'pages' },
      { to: '/admin/catalog/industries', label: 'Industries', icon: Building2, module: 'catalog' },
      { to: '/admin/catalog/modules', label: 'Modules & Pricing', icon: Package, module: 'catalog' },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon, module: 'media' },
    ],
  },
  {
    label: 'Site & Growth',
    items: [
      { to: '/admin/navigation', label: 'Navigation & Footer', icon: Compass, module: 'navigation' },
      { to: '/admin/seo', label: 'SEO & Redirects', icon: Globe, module: 'seo' },
      { to: '/admin/settings', label: 'Site Settings', icon: Settings, module: 'settings' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/admin/users', label: 'Users & Access', icon: Users, module: 'users' },
      { to: '/admin/audit', label: 'Activity & Versions', icon: Activity, module: 'audit' },
    ],
  },
])

const visibleNavGroups = computed(() =>
  navGroups.value
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => can(i.module, 'read')),
    }))
    .filter((g) => g.items.length > 0)
)

const loginUrl = computed(() => `/login?redirect-to=${encodeURIComponent(route.fullPath || '/admin')}`)

function isItemActive(item) {
  if (item.exact) return route.path === item.to || route.path === `${item.to}/`
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function handleGlobalKeydown(event) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (session.authenticated && session.hasAccess) {
      cmdkOpen.value = !cmdkOpen.value
    }
  }
}

async function handleSignOut() {
  await adminLogout()
  window.location.href = '/login'
}

watch(
  () => route.path,
  () => {
    mobileNavOpen.value = false
  }
)

onMounted(async () => {
  window.addEventListener('keydown', handleGlobalKeydown)
  try {
    collapsed.value = localStorage.getItem('erpextra-admin-sidebar') === '1'
  } catch (_) {
    /* ignore */
  }
  await loadAdminSession()
  if (session.status === 'ready' && !session.authenticated) {
    window.location.assign(loginUrl.value)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})

function toggleSidebar() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem('erpextra-admin-sidebar', collapsed.value ? '1' : '0')
  } catch (_) {
    /* ignore */
  }
}
</script>

<template>
  <div v-if="session.status === 'loading' || session.status === 'idle'" class="adm-boot">
    <div class="adm-boot__card">
      <BrandLogo :show-wordmark="true" badge size="sm" :interactive="false" />
      <p>Verifying session…</p>
    </div>
  </div>

  <div v-else-if="session.status === 'error'" class="adm-boot">
    <div class="adm-boot__card">
      <h1>Could not connect to admin API</h1>
      <p>{{ session.error }}</p>
      <button type="button" class="adm-btn adm-btn--primary" @click="loadAdminSession(true)">
        Retry
      </button>
    </div>
  </div>

  <div v-else-if="!session.authenticated" class="adm-boot">
    <div class="adm-boot__card">
      <BrandLogo :show-wordmark="true" badge size="sm" :interactive="false" />
      <h1>Sign in required</h1>
      <p>Redirecting to Frappe login…</p>
      <a :href="loginUrl" class="adm-btn adm-btn--primary">Continue to login</a>
    </div>
  </div>

  <div v-else-if="!session.hasAccess" class="adm-boot">
    <div class="adm-boot__card">
      <ShieldAlert :size="28" class="adm-boot__warn" aria-hidden="true" />
      <h1>Admin access required</h1>
      <p>
        Signed in as <strong>{{ session.user?.email || session.user?.name }}</strong>, but your account
        does not hold an ERPExtra Admin role (System Manager, Website Manager, Website Editor, or Sales Rep).
      </p>
      <div class="adm-actions">
        <a href="/" class="adm-btn">Back to website</a>
        <button type="button" class="adm-btn adm-btn--ghost" @click="handleSignOut">Sign out</button>
      </div>
    </div>
  </div>

  <div v-else class="adm-shell" :class="{ 'is-collapsed': collapsed }">
    <!-- Mobile backdrop -->
    <div
      v-if="mobileNavOpen"
      class="adm-mobile-backdrop"
      aria-hidden="true"
      @click="mobileNavOpen = false"
    />

    <!-- Sidebar -->
    <aside class="adm-sidebar" :class="{ 'is-open': mobileNavOpen }" aria-label="Admin navigation">
      <div class="adm-sidebar__top">
        <RouterLink to="/admin" class="adm-sidebar__brand">
          <BrandLogo :show-wordmark="!collapsed" badge size="sm" :interactive="false" />
          <span v-if="!collapsed" class="adm-sidebar__tag">Admin</span>
        </RouterLink>
        <button
          type="button"
          class="adm-btn adm-btn--ghost adm-btn--icon adm-sidebar__mobile-close"
          aria-label="Close navigation"
          @click="mobileNavOpen = false"
        >
          <X :size="16" aria-hidden="true" />
        </button>
      </div>

      <nav class="adm-sidebar__nav">
        <div v-for="group in visibleNavGroups" :key="group.label" class="adm-nav-group">
          <p v-if="!collapsed" class="adm-nav-group__label">{{ group.label }}</p>
          <ul class="adm-nav-list">
            <li v-for="item in group.items" :key="item.to">
              <RouterLink
                :to="item.to"
                class="adm-nav-link"
                :class="{ 'is-active': isItemActive(item) }"
                :aria-current="isItemActive(item) ? 'page' : undefined"
                :title="collapsed ? item.label : undefined"
              >
                <component :is="item.icon" :size="16" class="adm-nav-link__icon" aria-hidden="true" />
                <span v-if="!collapsed" class="adm-nav-link__text">{{ item.label }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </nav>

      <div class="adm-sidebar__foot">
        <a href="/app" class="adm-nav-link" :title="collapsed ? 'Frappe Desk' : undefined">
          <ExternalLink :size="15" class="adm-nav-link__icon" aria-hidden="true" />
          <span v-if="!collapsed" class="adm-nav-link__text">Open Frappe Desk</span>
        </a>
        <button
          type="button"
          class="adm-nav-link adm-sidebar__collapse-btn"
          :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          @click="toggleSidebar"
        >
          <PanelLeftOpen v-if="collapsed" :size="15" class="adm-nav-link__icon" aria-hidden="true" />
          <PanelLeftClose v-else :size="15" class="adm-nav-link__icon" aria-hidden="true" />
          <span v-if="!collapsed" class="adm-nav-link__text">Collapse</span>
        </button>
      </div>
    </aside>

    <!-- Main column -->
    <div class="adm-main-col">
      <header class="adm-topbar">
        <div class="adm-topbar__left">
          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--icon adm-topbar__menu-btn"
            aria-label="Open navigation"
            :aria-expanded="mobileNavOpen ? 'true' : 'false'"
            @click="mobileNavOpen = true"
          >
            <Menu :size="18" aria-hidden="true" />
          </button>

          <button
            type="button"
            class="adm-search-trigger"
            aria-label="Search site records"
            @click="cmdkOpen = true"
          >
            <Search :size="14" aria-hidden="true" />
            <span>Search pages, leads, industries…</span>
            <kbd>⌘K</kbd>
          </button>
        </div>

        <div class="adm-topbar__right">
          <a href="/" target="_blank" rel="noopener" class="adm-btn adm-btn--sm adm-btn--ghost">
            <span>View Site</span>
            <ExternalLink :size="13" aria-hidden="true" />
          </a>

          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--icon"
            :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleTheme"
          >
            <Sun v-if="theme === 'dark'" :size="16" aria-hidden="true" />
            <Moon v-else :size="16" aria-hidden="true" />
          </button>

          <div class="adm-user-chip">
            <span class="adm-user-chip__name">{{ session.user?.full_name || session.user?.name }}</span>
            <span class="adm-user-chip__role">{{ session.roles[0] }}</span>
          </div>

          <button
            type="button"
            class="adm-btn adm-btn--ghost adm-btn--icon"
            aria-label="Sign out"
            title="Sign out"
            @click="handleSignOut"
          >
            <LogOut :size="15" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main class="adm-content">
        <RouterView />
      </main>
    </div>

    <AdminCommandPalette :open="cmdkOpen" @close="cmdkOpen = false" />
    <AdminToast />
  </div>
</template>

<style scoped>
.adm-boot {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: 24px;
  background: var(--erp-bg-alt);
  color: var(--erp-text);
}

.adm-boot__card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: min(440px, 100%);
  padding: 28px 24px;
  border: 1px solid var(--erp-border);
  border-radius: 8px;
  background: var(--erp-surface);
  text-align: center;
}

.adm-boot__card h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.adm-boot__card p {
  margin: 0;
  font-size: 13.5px;
  color: var(--erp-text-soft);
}

.adm-boot__warn {
  color: var(--erp-warning);
}

.adm-sidebar {
  position: sticky;
  top: 0;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--adm-border);
  background: var(--adm-surface);
  z-index: 30;
}

.adm-sidebar__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--adm-topbar-h);
  padding: 0 14px;
  border-bottom: 1px solid var(--adm-border);
}

.adm-sidebar__brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: var(--adm-ink);
  min-width: 0;
}

.adm-sidebar__tag {
  padding: 1px 6px;
  border: 1px solid var(--adm-accent-border);
  border-radius: 4px;
  background: var(--adm-accent-subtle);
  color: var(--erp-accent-2);
  font-family: var(--erp-font-mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
}

.adm-sidebar__mobile-close {
  display: none;
}

.adm-sidebar__nav {
  flex: 1;
  overflow-y: auto;
  padding: 12px 8px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.adm-nav-group__label {
  margin: 0 0 4px;
  padding: 0 10px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--adm-ink-faint);
}

.adm-nav-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.adm-nav-link {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 34px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--adm-radius);
  background: transparent;
  color: var(--adm-ink-soft);
  font-size: 13.5px;
  font-weight: 500;
  text-decoration: none;
  cursor: pointer;
  transition: background-color 120ms ease-out, color 120ms ease-out;
}

.adm-nav-link:hover {
  background: var(--erp-surface-2);
  color: var(--adm-ink);
}

.adm-nav-link.is-active {
  background: var(--adm-accent-subtle);
  color: var(--erp-accent-2);
  font-weight: 600;
}

.adm-nav-link__icon {
  flex-shrink: 0;
}

.adm-nav-link__text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-sidebar__foot {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  border-top: 1px solid var(--adm-border);
}

.adm-main-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 100dvh;
}

.adm-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: var(--adm-topbar-h);
  padding: 0 20px;
  border-bottom: 1px solid var(--adm-border);
  background: var(--adm-surface);
}

.adm-topbar__left,
.adm-topbar__right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.adm-topbar__menu-btn {
  display: none;
}

.adm-search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 240px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--adm-border-strong);
  border-radius: var(--adm-radius);
  background: var(--adm-surface-subtle);
  color: var(--adm-ink-faint);
  font-size: 13px;
  cursor: pointer;
}

.adm-search-trigger:hover {
  border-color: var(--erp-strong);
  color: var(--adm-ink-soft);
}

.adm-search-trigger kbd {
  margin-left: auto;
  padding: 1px 5px;
  border: 1px solid var(--adm-border);
  border-radius: 3px;
  background: var(--adm-surface);
  font-family: var(--erp-font-mono);
  font-size: 11px;
  color: var(--adm-ink-soft);
}

.adm-user-chip {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding-left: 8px;
  border-left: 1px solid var(--adm-border);
  line-height: 1.2;
}

.adm-user-chip__name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--adm-ink);
}

.adm-user-chip__role {
  font-size: 11px;
  color: var(--adm-ink-faint);
}

.adm-content {
  flex: 1;
  min-width: 0;
}

.adm-mobile-backdrop {
  display: none;
}

@media (max-width: 960px) {
  .adm-topbar {
    padding: 0 12px;
  }

  .adm-topbar__menu-btn,
  .adm-sidebar__mobile-close {
    display: inline-flex;
  }

  .adm-sidebar__collapse-btn,
  .adm-user-chip {
    display: none;
  }

  .adm-search-trigger {
    min-width: 0;
    width: auto;
  }

  .adm-search-trigger span {
    display: none;
  }

  .adm-mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 40;
    background: rgba(12, 18, 22, 0.45);
  }

  .adm-sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: 256px;
    z-index: 50;
    transform: translateX(-100%);
    transition: transform 160ms ease-out;
  }

  .adm-sidebar.is-open {
    transform: translateX(0);
  }
}
</style>
