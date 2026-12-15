import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import PageHeader from '../components/PageHeader'
import PageShell, { PageBody, PageScroll, KpiRow, KpiCard } from '../components/PageShell'
import { Skeleton } from '../components/Skeleton'
import ProductForm from '../components/marketplace/ProductForm'
import StorePanel from '../components/marketplace/StorePanel'
import MarketCreatePanel from '../components/marketplace/MarketCreatePanel'
import MarketStores from '../components/marketplace/MarketStores'
import MarketActivity from '../components/marketplace/MarketActivity'
import MarketProductsTable from '../components/marketplace/MarketProductsTable'
import { PILL_PRIMARY, storeLabel } from '../components/marketplace/marketplaceUi'
import { Notice, BillingLink } from '../components/ai/aiUi'
import {
  createMarketplaceProduct,
  deleteMarketplaceProduct,
  fetchMarketplaceDrift,
  fetchMarketplaceProducts,
  fetchMarketplaceStores,
  syncMarketplaceProduct,
  updateMarketplaceProduct,
} from '../lib/marketplaceApi'
import { showToast } from '../lib/toast'

function LoadingState() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading marketplace">
      <Skeleton className="h-28 w-full animate-pulse !bg-[#eeead7]" />
      <Skeleton className="h-40 w-full animate-pulse !bg-[#eeead7]" />
      <Skeleton className="h-40 w-full animate-pulse !bg-[#eeead7]" />
    </div>
  )
}

function syncedCount(products) {
  return (products || []).filter((p) =>
    (p.listings || []).some((l) => l.status === 'synced' && !l.outOfDate),
  ).length
}

export default function MarketplacePage() {
  const [stores, setStores] = useState([])
  const [products, setProducts] = useState([])
  const [drift, setDrift] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(null)
  const [tab, setTab] = useState('catalog')
  const [selected, setSelected] = useState(() => new Set())
  const mounted = useRef(true)
  const selectedInit = useRef(false)

  const refresh = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setError(null)
    if (quiet) setRefreshing(true)
    try {
      const [s, p, d] = await Promise.all([
        fetchMarketplaceStores(),
        fetchMarketplaceProducts(),
        fetchMarketplaceDrift().catch(() => ({ items: [] })),
      ])
      if (!mounted.current) return
      setStores(s.stores || [])
      setProducts(p.products || [])
      setDrift(d.items || [])
      setError(null)
    } catch (err) {
      if (!mounted.current) return
      if (!quiet) setError(err)
    } finally {
      if (!mounted.current) return
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    refresh()
    return () => {
      mounted.current = false
    }
  }, [refresh])

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      refresh({ quiet: true })
    }
    const id = window.setInterval(tick, 8_000)
    window.addEventListener('focus', tick)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', tick)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [refresh])

  // Default-select connected stores once after first load.
  useEffect(() => {
    if (selectedInit.current || !stores.length) return
    selectedInit.current = true
    setSelected(
      new Set(
        stores
          .filter((s) => s.connected || s.status === 'connected')
          .map((s) => s.id),
      ),
    )
  }, [stores])

  const onSaveProduct = async (body) => {
    setSaving(true)
    try {
      if (editing?.id) {
        const res = await updateMarketplaceProduct(editing.id, body)
        setProducts((list) => list.map((p) => (p.id === res.product.id ? res.product : p)))
        showToast('Product updated')
      } else {
        const res = await createMarketplaceProduct(body)
        setProducts((list) => [res.product, ...list])
        showToast('Product created')
      }
      setFormOpen(false)
      setEditing(null)
      refresh({ quiet: true })
    } catch (err) {
      showToast(err.message || 'Could not save product', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (product) => {
    if (!window.confirm(`Delete "${product.title}"? Store listings on the live shops are not removed.`)) return
    try {
      await deleteMarketplaceProduct(product.id)
      setProducts((list) => list.filter((p) => p.id !== product.id))
      showToast('Product deleted')
      refresh({ quiet: true })
    } catch (err) {
      showToast(err.message || 'Could not delete', 'error')
    }
  }

  const onSync = async (product, storeId) => {
    setSyncing(product.id)
    try {
      const res = await syncMarketplaceProduct(product.id, [storeId])
      setProducts((list) => list.map((p) => (p.id === res.product.id ? res.product : p)))
      if (res.ok) showToast(`Synced to ${storeLabel(storeId)}`)
      else showToast(res.results?.[0]?.error || 'Sync failed', 'error')
      refresh({ quiet: true })
    } catch (err) {
      if (err.product) setProducts((list) => list.map((p) => (p.id === err.product.id ? err.product : p)))
      showToast(err.message || 'Sync failed', 'error')
    } finally {
      setSyncing(null)
    }
  }

  const onSyncSelected = async (product) => {
    const targets = [...selected]
    if (!targets.length) {
      showToast('Select at least one connected store', 'error')
      return
    }
    setSyncing(product.id)
    try {
      const res = await syncMarketplaceProduct(product.id, targets)
      setProducts((list) => list.map((p) => (p.id === res.product.id ? res.product : p)))
      if (res.ok) showToast(`Synced to ${targets.length} store${targets.length === 1 ? '' : 's'}`)
      else showToast(res.results?.find((r) => r.error)?.error || 'Sync failed', 'error')
      refresh({ quiet: true })
    } catch (err) {
      if (err.product) setProducts((list) => list.map((p) => (p.id === err.product.id ? err.product : p)))
      showToast(err.message || 'Sync failed', 'error')
    } finally {
      setSyncing(null)
    }
  }

  const toggleStore = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAllStores = () => {
    const connected = stores.filter((s) => s.connected || s.status === 'connected')
    const allOn = connected.length > 0 && connected.every((s) => selected.has(s.id))
    setSelected(allOn ? new Set() : new Set(connected.map((s) => s.id)))
  }

  const connectedStores = useMemo(
    () => stores.filter((s) => s.connected || s.status === 'connected').length,
    [stores],
  )
  const synced = useMemo(() => syncedCount(products), [products])

  if (error?.code === 'PLAN_REQUIRED') {
    return (
      <PageShell>
        <PageHeader title="Marketplace" subtitle="One catalog, synced to every connected store." />
        <PageScroll>
          <Notice
            tone="warn"
            title="Upgrade to unlock Marketplace"
            action={<BillingLink>View plans and pay</BillingLink>}
          >
            Marketplace uses the same plan gate as Compose. Activate a plan in Billing to continue.
          </Notice>
        </PageScroll>
      </PageShell>
    )
  }

  const tabs = [
    { id: 'catalog', label: 'Catalog' },
    { id: 'stores', label: 'Stores' },
    { id: 'queue', label: 'Sync queue', count: drift.length },
  ]

  return (
    <PageShell>
      <PageHeader
        title="Marketplace"
        subtitle="Upload and sync products to your connected stores in one place."
        action={
          !formOpen ? (
            <button
              type="button"
              className={PILL_PRIMARY}
              onClick={() => {
                setEditing(null)
                setFormOpen(true)
                setTab('catalog')
              }}
            >
              New product
            </button>
          ) : null
        }
      />

      <div className="mb-3 flex shrink-0">
        <div className="saas-tabs">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`saas-tab ${tab === t.id ? 'saas-tab--active' : ''}`}
            >
              {t.label}
              {t.count > 0 ? (
                <span className="ml-1.5 rounded-full bg-[#eeead7] px-1.5 py-0.5 text-[10px] font-bold text-[#6d0808]">
                  {t.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <KpiRow className="design-kpi-row--5 mb-3 shrink-0">
        <KpiCard label="Products" value={products.length} tone="accent" />
        <KpiCard label="Synced" value={synced} hint="At least one store" tone="soft" />
        <KpiCard label="Needs sync" value={drift.length} hint="Out of date" />
        <KpiCard label="Stores" value={stores.length} hint={`${connectedStores} connected`} />
        <KpiCard label="Selected" value={selected.size} hint="Sync targets" />
      </KpiRow>

      <PageBody className="flex min-h-0 flex-col">
        <PageScroll className="space-y-3 pb-6">
          {loading ? (
            <LoadingState />
          ) : (
            <>
              {error ? (
                <Notice tone="danger" title="Could not load Marketplace">
                  {error.message}{' '}
                  <button
                    type="button"
                    className="underline"
                    onClick={() => {
                      setLoading(true)
                      refresh()
                    }}
                  >
                    Retry
                  </button>
                </Notice>
              ) : null}

              {tab === 'catalog' ? (
                <>
                  <div className="bulk-workspace">
                    <MarketCreatePanel
                      formOpen={formOpen}
                      editing={editing}
                      saving={saving}
                      onOpen={() => {
                        setEditing(null)
                        setFormOpen(true)
                      }}
                      onSave={onSaveProduct}
                      onCancel={() => {
                        setFormOpen(false)
                        setEditing(null)
                      }}
                    />
                    <MarketStores
                      stores={stores}
                      selected={selected}
                      onToggle={toggleStore}
                      onSelectAll={selectAllStores}
                    />
                    <MarketActivity
                      drift={drift}
                      products={products}
                      selectedStores={selected}
                      syncing={syncing}
                      onSyncProduct={onSync}
                    />
                  </div>
                  <MarketProductsTable
                    products={products}
                    drift={drift}
                    selectedStores={selected}
                    syncing={syncing}
                    onEdit={(p) => {
                      setEditing(p)
                      setFormOpen(true)
                    }}
                    onDelete={onDelete}
                    onSyncSelected={onSyncSelected}
                  />
                </>
              ) : null}

              {tab === 'stores' ? (
                <StorePanel
                  stores={stores}
                  refreshing={refreshing}
                  onRefresh={() => refresh({ quiet: true })}
                  onChanged={() => refresh({ quiet: true })}
                />
              ) : null}

              {tab === 'queue' ? (
                formOpen ? (
                  <ProductForm
                    product={editing}
                    saving={saving}
                    onSave={onSaveProduct}
                    onCancel={() => {
                      setFormOpen(false)
                      setEditing(null)
                    }}
                  />
                ) : (
                  <MarketActivity
                    drift={drift}
                    products={products}
                    selectedStores={selected}
                    syncing={syncing}
                    onSyncProduct={onSync}
                  />
                )
              ) : null}
            </>
          )}
        </PageScroll>
      </PageBody>
    </PageShell>
  )
}
