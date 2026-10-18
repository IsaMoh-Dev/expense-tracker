import { useState } from 'react'
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import {
  LayoutDashboard, Receipt, Tag, Menu, X, TrendingUp,
} from 'lucide-react'

import DashboardPage  from './pages/DashboardPage'
import ExpensesPage   from './pages/ExpensesPage'
import CategoriesPage from './pages/CategoriesPage'

/**
 * APP.TSX — root component: routing + shell layout
 *
 * WHAT LIVES HERE:
 *  1. BrowserRouter  — gives every child component access to URL/history
 *  2. Routes + Route — declares which page renders at which URL path
 *  3. Shell layout   — sidebar nav + top bar that wrap every page
 *  4. Toaster        — react-hot-toast notification portal (renders toasts globally)
 *
 * REACT ROUTER v6 CONCEPTS:
 *  <BrowserRouter>   — uses the HTML5 History API (real URLs, no hash)
 *  <Routes>          — looks at the current URL and renders the first matching <Route>
 *  <Route path="/" element={<Page />} /> — when URL = "/" render <Page />
 *  <Navigate to="/" /> — immediate redirect (used as a catch-all)
 *  <NavLink>         — like <a> but adds an "active" class when the URL matches
 */

/** Navigation items — defined once, rendered in both sidebar and mobile nav */
const NAV_ITEMS = [
  { to: '/',            label: 'Dashboard',  icon: LayoutDashboard },
  { to: '/expenses',    label: 'Expenses',   icon: Receipt },
  { to: '/categories',  label: 'Categories', icon: Tag },
]

export default function App() {
  // Mobile sidebar open/close state
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <BrowserRouter>
      {/*
        react-hot-toast Toaster — renders a fixed portal for toast notifications.
        Any component that calls toast.success() / toast.error() will show here.
        position="top-right" is the standard UX position.
      */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '10px',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      {/* ── SHELL LAYOUT ──────────────────────────────────── */}
      <div className="flex h-screen bg-gray-50 overflow-hidden">

        {/* ── SIDEBAR (desktop: always visible, mobile: overlay) ── */}
        <>
          {/* Mobile backdrop — clicking it closes the sidebar */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-20 bg-black/40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
          )}

          <aside
            className={`
              fixed inset-y-0 left-0 z-30
              flex flex-col w-64
              bg-white border-r border-gray-100 shadow-sm
              transition-transform duration-300 ease-in-out
              lg:static lg:translate-x-0
              ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}
            aria-label="Sidebar navigation"
          >
            {/* Logo / brand */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
              <div className="p-2 bg-blue-600 rounded-xl">
                <TrendingUp size={20} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 leading-tight">
                  Expense Tracker
                </p>
                <p className="text-xs text-gray-400">Spring Boot + React</p>
              </div>
            </div>

            {/* Nav links */}
            <nav className="flex-1 px-3 py-4 space-y-1" role="navigation">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}   // 'end' means only match exactly "/" not "/expenses"
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                     transition-colors duration-150
                     ${isActive
                       ? 'bg-blue-50 text-blue-700'           // active style
                       : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'  // inactive
                     }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        size={18}
                        className={isActive ? 'text-blue-600' : 'text-gray-400'}
                      />
                      {label}
                    </>
                  )}
                </NavLink>
              ))}
            </nav>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100">
              <p className="text-xs text-gray-400">
                Java Spring Boot + PostgreSQL
              </p>
              <p className="text-xs text-gray-300 mt-0.5">v1.0.0</p>
            </div>
          </aside>
        </>

        {/* ── MAIN CONTENT AREA ─────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Top bar — mobile hamburger + page context */}
          <header className="flex items-center gap-4 px-4 py-3 bg-white border-b border-gray-100 lg:hidden">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-600 rounded-lg">
                <TrendingUp size={16} className="text-white" />
              </div>
              <span className="font-semibold text-gray-900 text-sm">
                Expense Tracker
              </span>
            </div>
            {/* Close button on mobile when sidebar is open */}
            {sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation"
                className="ml-auto p-2 rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            )}
          </header>

          {/* Scrollable page content */}
          <main className="flex-1 overflow-y-auto" role="main">
            {/*
              ROUTES — React Router renders the matching page component here.

              path="/"            → DashboardPage
              path="/expenses"    → ExpensesPage
              path="/categories"  → CategoriesPage
              path="*"            → redirect to "/" (catch-all for unknown URLs)
            */}
            <Routes>
              <Route path="/"           element={<DashboardPage />} />
              <Route path="/expenses"   element={<ExpensesPage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              {/* Redirect any unknown path back to dashboard */}
              <Route path="*"           element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}
