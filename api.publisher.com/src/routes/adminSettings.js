import { Router } from 'express'
import { requirePlatformAdmin } from '../middleware/admin.js'
import { BANK_METHOD_IDS, PLAN_PRICES, AI_CREDIT_ALLOWANCES } from '../lib/plans.js'
import { loadBankDetails, saveBankDetails, validateBankDetailsInput } from '../lib/bankSettings.js'
import { listAudit } from '../lib/auditLog.js'
import { AI_CREDIT_COSTS, PUBLIC_COST_KEYS, available } from '../lib/credits.js'
import { creditStore } from '../lib/creditStore.js'
import {
  MODULE_DEFS,
  PERMISSION_DEFS,
  ROLE_DEFS,
  loadModules,
  saveModules,
  loadSystem,
  saveSystem,
  loadMaintenance,
  saveMaintenance,
  loadRoles,
  saveRoles,
  integrationStatus,
} from '../lib/platformConfig.js'

const router = Router()

router.get('/admin/settings/bank-details', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const { banks, source, updatedAt, updatedBy } = await loadBankDetails()
    res.json({ ok: true, banks, source, updatedAt, updatedBy, allowedIds: BANK_METHOD_IDS })
  } catch (err) {
    next(err)
  }
})

router.put('/admin/settings/bank-details', requirePlatformAdmin, async (req, res, next) => {
  try {
    const result = validateBankDetailsInput(req.body?.banks)
    if (!result.ok) {
      return res.status(400).json({ ok: false, error: result.errors[0], errors: result.errors })
    }
    const actor = req.adminUser?.email || ''
    const record = await saveBankDetails(result.banks, { actor })
    res.json({
      ok: true,
      banks: result.banks,
      source: 'database',
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      allowedIds: BANK_METHOD_IDS,
    })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/audit-log', requirePlatformAdmin, async (req, res, next) => {
  try {
    const entries = await listAudit({ limit: req.query?.limit })
    res.json({ ok: true, entries })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/modules', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const data = await loadModules()
    res.json({ ok: true, ...data, defs: MODULE_DEFS })
  } catch (err) {
    next(err)
  }
})

router.put('/admin/settings/modules', requirePlatformAdmin, async (req, res, next) => {
  try {
    const actor = req.adminUser?.email || 'admin'
    const saved = await saveModules(req.body?.modules ?? req.body?.value ?? req.body, { actor })
    res.json({ ok: true, ...saved, defs: MODULE_DEFS, source: 'database' })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/system', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const data = await loadSystem()
    res.json({ ok: true, ...data })
  } catch (err) {
    next(err)
  }
})

router.put('/admin/settings/system', requirePlatformAdmin, async (req, res, next) => {
  try {
    const actor = req.adminUser?.email || 'admin'
    const saved = await saveSystem(req.body?.system ?? req.body?.value ?? req.body, { actor })
    res.json({ ok: true, ...saved, source: 'database' })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/maintenance', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const data = await loadMaintenance()
    res.json({ ok: true, ...data })
  } catch (err) {
    next(err)
  }
})

router.put('/admin/settings/maintenance', requirePlatformAdmin, async (req, res, next) => {
  try {
    const actor = req.adminUser?.email || 'admin'
    const saved = await saveMaintenance(req.body?.maintenance ?? req.body?.value ?? req.body, { actor })
    res.json({ ok: true, ...saved, source: 'database' })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/roles', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const data = await loadRoles()
    res.json({ ok: true, ...data, permissionDefs: PERMISSION_DEFS, roleDefs: ROLE_DEFS })
  } catch (err) {
    next(err)
  }
})

router.put('/admin/settings/roles', requirePlatformAdmin, async (req, res, next) => {
  try {
    const actor = req.adminUser?.email || 'admin'
    const payload = Array.isArray(req.body?.roles)
      ? { roles: req.body.roles }
      : Array.isArray(req.body)
        ? { roles: req.body }
        : req.body?.value || req.body || {}
    const saved = await saveRoles(payload, { actor })
    res.json({ ok: true, ...saved, permissionDefs: PERMISSION_DEFS, source: 'database' })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/integrations', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const integrations = integrationStatus()
    const configured = integrations.filter((i) => i.configured).length
    res.json({
      ok: true,
      integrations,
      summary: { total: integrations.length, configured, missing: integrations.length - configured },
    })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/plans', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const plans = Object.entries(PLAN_PRICES).map(([id, price]) => ({
      id,
      price,
      aiCredits: AI_CREDIT_ALLOWANCES[id] ?? 0,
    }))
    res.json({ ok: true, plans, note: 'Prices are defined in server plan config and are not editable here.' })
  } catch (err) {
    next(err)
  }
})

router.get('/admin/settings/ai-credits', requirePlatformAdmin, async (_req, res, next) => {
  try {
    const store = creditStore()
    const rawAccounts = typeof store.listAccounts === 'function' ? await store.listAccounts({ limit: 50 }) : []
    const accounts = rawAccounts.map((a) => ({
      workspaceId: a.workspaceId,
      plan: a.plan,
      monthlyAllowance: a.monthlyAllowance || 0,
      used: a.used || 0,
      reserved: a.reserved || 0,
      topupBalance: a.topupBalance || 0,
      balance: Math.max(0, available(a)),
      periodEnd: a.periodEnd,
      updatedAt: a.updatedAt,
    }))
    const costs = Object.fromEntries(PUBLIC_COST_KEYS.map((k) => [k, AI_CREDIT_COSTS[k]]))
    res.json({
      ok: true,
      allowances: AI_CREDIT_ALLOWANCES,
      costs,
      topupPacks: [
        { credits: 400, price: 10 },
        { credits: 1200, price: 25 },
      ],
      accounts,
      summary: {
        workspaces: accounts.length,
        lowBalance: accounts.filter((a) => a.balance <= Math.max(10, a.monthlyAllowance * 0.2)).length,
        totalUsed: accounts.reduce((s, a) => s + (a.used || 0), 0),
      },
    })
  } catch (err) {
    next(err)
  }
})

export default router
