import { computed, readonly, ref } from 'vue'
import { getDemoModules, getIndustry, getIndustryCatalog, getIndustryMatrix } from '@/api/frappe'
import {
  findIndustries,
  industryHref,
  matchedSynonym,
  normalizeTone,
} from '@/utils/industrySearch'

const catalog = ref({ groups: [], total: 0 })
const loading = ref(false)
const loaded = ref(false)
const error = ref('')
let inflightPromise = null

const matrix = ref({ modules: [], rows: [] })
const matrixLoading = ref(false)
const matrixLoaded = ref(false)
const matrixError = ref('')
let inflightMatrixPromise = null

const demoModules = ref([])
const demoModulesLoading = ref(false)
const demoModulesLoaded = ref(false)
const demoModulesError = ref('')
let inflightModulesPromise = null

const industryDetailCache = new Map()
const industryDetailInflight = new Map()

async function ensureCatalog({ force = false } = {}) {
  if (loaded.value && !force) {
    return catalog.value
  }
  if (inflightPromise && !force) {
    return inflightPromise
  }

  loading.value = true
  error.value = ''

  inflightPromise = getIndustryCatalog()
    .then((data) => {
      const groups = Array.isArray(data?.groups)
        ? data.groups.map((g) => ({
            slug: g.slug || '',
            title: g.title || '',
            tone: normalizeTone(g.tone),
            description: g.description || '',
            industries: Array.isArray(g.industries) ? g.industries : [],
          }))
        : []
      const total =
        typeof data?.total === 'number'
          ? data.total
          : groups.reduce((sum, g) => sum + g.industries.length, 0)

      catalog.value = { groups, total }
      loaded.value = true
      return catalog.value
    })
    .catch((err) => {
      error.value = err?.message || 'Unable to load industries right now.'
      throw err
    })
    .finally(() => {
      loading.value = false
      inflightPromise = null
    })

  return inflightPromise
}

async function ensureMatrix({ force = false } = {}) {
  if (matrixLoaded.value && !force) {
    return matrix.value
  }
  if (inflightMatrixPromise && !force) {
    return inflightMatrixPromise
  }

  matrixLoading.value = true
  matrixError.value = ''

  inflightMatrixPromise = getIndustryMatrix()
    .then((data) => {
      matrix.value = {
        modules: Array.isArray(data?.modules) ? data.modules : [],
        rows: Array.isArray(data?.rows) ? data.rows : [],
      }
      matrixLoaded.value = true
      return matrix.value
    })
    .catch((err) => {
      matrixError.value = err?.message || 'Unable to load industry module matrix.'
      throw err
    })
    .finally(() => {
      matrixLoading.value = false
      inflightMatrixPromise = null
    })

  return inflightMatrixPromise
}

async function ensureDemoModules({ force = false } = {}) {
  if (demoModulesLoaded.value && !force) {
    return demoModules.value
  }
  if (inflightModulesPromise && !force) {
    return inflightModulesPromise
  }

  demoModulesLoading.value = true
  demoModulesError.value = ''

  inflightModulesPromise = getDemoModules()
    .then((list) => {
      demoModules.value = Array.isArray(list) ? list : []
      demoModulesLoaded.value = true
      return demoModules.value
    })
    .catch((err) => {
      demoModulesError.value = err?.message || 'Unable to load module pricing.'
      throw err
    })
    .finally(() => {
      demoModulesLoading.value = false
      inflightModulesPromise = null
    })

  return inflightModulesPromise
}

async function fetchIndustryDetail(slug, { force = false } = {}) {
  const key = String(slug || '').trim().toLowerCase()
  if (!key) throw new Error('Industry slug is required.')

  if (industryDetailCache.has(key) && !force) {
    return industryDetailCache.get(key)
  }
  if (industryDetailInflight.has(key) && !force) {
    return industryDetailInflight.get(key)
  }

  const req = getIndustry(key)
    .then((data) => {
      industryDetailCache.set(key, data)
      return data
    })
    .finally(() => {
      industryDetailInflight.delete(key)
    })

  industryDetailInflight.set(key, req)
  return req
}

export { findIndustries, industryHref, matchedSynonym, normalizeTone }

export function useIndustryCatalog() {
  const groups = computed(() => catalog.value.groups)
  const total = computed(() => catalog.value.total)

  const allIndustries = computed(() => {
    const flattened = []
    for (const group of catalog.value.groups) {
      for (const ind of group.industries) {
        flattened.push({
          ...ind,
          groupSlug: group.slug,
          groupTitle: group.title,
          groupTone: group.tone,
        })
      }
    }
    return flattened
  })

  return {
    groups,
    total,
    allIndustries,
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    ensureCatalog,
    fetchIndustryDetail,
    findIndustries,
    industryHref,
  }
}

export function useIndustryMatrix() {
  return {
    matrix: readonly(matrix),
    loading: readonly(matrixLoading),
    loaded: readonly(matrixLoaded),
    error: readonly(matrixError),
    ensureMatrix,
  }
}

export function useDemoModules() {
  return {
    demoModules: readonly(demoModules),
    loading: readonly(demoModulesLoading),
    loaded: readonly(demoModulesLoaded),
    error: readonly(demoModulesError),
    ensureDemoModules,
  }
}
