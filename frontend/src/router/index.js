import { createRouter, createWebHistory } from 'vue-router'
import CmsPage from '@/pages/CmsPage.vue'
import IndustryDetails from '@/pages/IndustryDetails.vue'

const cmsRoutes = [
  'erpextra',
  'platform',
  'industries',
  'modules',
  'how-we-work',
  'clients',
  'partners',
  'resources',
  'request-a-demo',
  'privacy-policy',
]

const adminRoutes = {
  path: '/admin',
  component: () => import('@/admin/AdminLayout.vue'),
  meta: { isAdmin: true },
  children: [
    {
      path: '',
      name: 'admin-dashboard',
      component: () => import('@/admin/modules/dashboard/DashboardView.vue'),
      meta: { isAdmin: true, title: 'Dashboard — ERPExtra Admin' },
    },
    {
      path: 'leads',
      name: 'admin-leads',
      component: () => import('@/admin/modules/leads/LeadsInboxView.vue'),
      meta: { isAdmin: true, title: 'Leads Inbox — ERPExtra Admin' },
    },
    {
      path: 'pages',
      name: 'admin-pages',
      component: () => import('@/admin/modules/pages/PagesListView.vue'),
      meta: { isAdmin: true, title: 'Pages — ERPExtra Admin' },
    },
    {
      path: 'pages/:name',
      name: 'admin-page-editor',
      component: () => import('@/admin/modules/pages/PageEditorView.vue'),
      meta: { isAdmin: true, title: 'Edit Page — ERPExtra Admin' },
    },
    {
      path: 'catalog/industries',
      name: 'admin-industries',
      component: () => import('@/admin/modules/catalog/IndustriesView.vue'),
      meta: { isAdmin: true, title: 'Industries — ERPExtra Admin' },
    },
    {
      path: 'catalog/industries/:name',
      name: 'admin-industry-editor',
      component: () => import('@/admin/modules/catalog/IndustryEditorView.vue'),
      meta: { isAdmin: true, title: 'Edit Industry — ERPExtra Admin' },
    },
    {
      path: 'catalog/modules',
      name: 'admin-modules',
      component: () => import('@/admin/modules/catalog/ModulesPricingView.vue'),
      meta: { isAdmin: true, title: 'Demo Modules & Pricing — ERPExtra Admin' },
    },
    {
      path: 'navigation',
      name: 'admin-navigation',
      component: () => import('@/admin/modules/navigation/NavigationView.vue'),
      meta: { isAdmin: true, title: 'Navigation & Footer — ERPExtra Admin' },
    },
    {
      path: 'media',
      name: 'admin-media',
      component: () => import('@/admin/modules/media/MediaLibraryView.vue'),
      meta: { isAdmin: true, title: 'Media Library — ERPExtra Admin' },
    },
    {
      path: 'seo',
      name: 'admin-seo',
      component: () => import('@/admin/modules/seo/SeoView.vue'),
      meta: { isAdmin: true, title: 'SEO & Redirects — ERPExtra Admin' },
    },
    {
      path: 'settings',
      name: 'admin-settings',
      component: () => import('@/admin/modules/settings/SettingsView.vue'),
      meta: { isAdmin: true, title: 'Site Settings — ERPExtra Admin' },
    },
    {
      path: 'users',
      name: 'admin-users',
      component: () => import('@/admin/modules/users/UsersView.vue'),
      meta: { isAdmin: true, title: 'Users & Access — ERPExtra Admin' },
    },
    {
      path: 'audit',
      name: 'admin-audit',
      component: () => import('@/admin/modules/audit/AuditLogView.vue'),
      meta: { isAdmin: true, title: 'Activity & Versions — ERPExtra Admin' },
    },
  ],
}

const routes = [
  adminRoutes,
  {
    path: '/preview/:pathMatch(.*)*',
    name: 'page-preview',
    component: CmsPage,
    props: { isPreview: true },
  },
  {
    path: '/',
    name: 'home',
    component: CmsPage,
    props: { cmsRoute: 'erpextra' },
  },
  {
    path: '/industries/:id',
    name: 'industry-details',
    component: IndustryDetails,
  },
  ...cmsRoutes.map((slug) => ({
    path: `/${slug}`,
    name: slug,
    component: CmsPage,
    props: { cmsRoute: slug },
  })),
  {
    path: '/:pathMatch(.*)*',
    name: 'fallback',
    component: CmsPage,
  },
]

const router = createRouter({
  history: createWebHistory('/'),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    if (to.path === from.path) return false
    return { top: 0 }
  },
})

router.afterEach((to) => {
  if (to.meta?.title) {
    document.title = to.meta.title
  }
})

export default router
