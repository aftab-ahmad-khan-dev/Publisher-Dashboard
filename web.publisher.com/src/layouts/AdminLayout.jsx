import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import AdminSidebar from '../components/admin/AdminSidebar'
import AdminTopBar from '../components/admin/AdminTopBar'

/** Separate admin dashboard shell (Design admin-01). */
export default function AdminLayout() {
  const location = useLocation()

  return (
    <div className="dashboard-shell saas-app-shell admin-app-shell flex h-dvh max-h-dvh overflow-hidden overscroll-none">
      <AdminSidebar />
      <div className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden bg-[#F7F7F7]">
        <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden overscroll-y-contain">
          <div className="saas-content-frame saas-content-frame--wide flex min-h-0 flex-1 flex-col overflow-hidden">
            <AdminTopBar />
            <div className="min-h-0 flex-1 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={location.pathname + location.search}
                  className="flex h-full min-h-0 flex-col"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Outlet />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
