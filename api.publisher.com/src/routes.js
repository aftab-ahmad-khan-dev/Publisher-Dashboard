import { Router } from 'express'
import dataRoutes from './routes/data.js'
import publishRoutes from './routes/publish.js'
import eventsRoutes from './routes/events.js'
import authRoutes from './routes/auth.js'
import cronRoutes from './routes/cron.js'
import bulkRoutes from './routes/bulk.js'
import emailRoutes from './routes/email.js'
import mediaRoutes from './routes/media.js'
import adminRoutes from './routes/admin.js'
import adminSettingsRoutes from './routes/adminSettings.js'
import billingRoutes from './routes/billing.js'
import salesRoutes from './routes/sales.js'
import connectRoutes from './routes/connect.js'
import aiRoutes from './routes/ai.js'
import marketplaceRoutes from './routes/marketplace.js'

const router = Router()

router.use(dataRoutes)
router.use(adminRoutes)
router.use(adminSettingsRoutes)
router.use(billingRoutes)
router.use(publishRoutes)
router.use(eventsRoutes)
router.use(authRoutes)
router.use(cronRoutes)
router.use(bulkRoutes)
router.use(emailRoutes)
router.use(salesRoutes)
router.use(mediaRoutes)
router.use(connectRoutes)
router.use(aiRoutes)
router.use(marketplaceRoutes)

export default router
