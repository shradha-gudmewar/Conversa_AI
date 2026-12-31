import React, { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Bell,
  Briefcase,
  Crown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { ConversaLogo } from '../brand/ConversaLogo'
import { useAuth } from '../../app/AuthContext'
import { api } from '../../services/api'
import { fetchNotifications, isDemoMode } from '../../services/dataProvider'
import { cn, getFirstName } from '../../utils/format'
import type { NotificationItem } from '../../types'

interface DashboardLayoutProps {
  children: React.ReactNode
  title?: string
  subtitle?: string
  sidebarCardVariant?: 'upgrade' | 'encourage'
  headerActions?: React.ReactNode
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/practice', label: 'Practice', icon: Mic },
  { to: '/practice/group-discussion', label: 'Group Discussion', icon: Users },
  { to: '/practice/interview', label: 'Interviews', icon: Briefcase },
  { to: '/analysis', label: 'Analysis', icon: BarChart3 },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  title,
  subtitle,
  sidebarCardVariant = 'upgrade',
  headerActions,
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    fetchNotifications().then((res) => {
      setNotifications(res.items || [])
      setUnreadCount(res.unread_count || 0)
    })
  }, [])

  const handleMarkAllRead = async () => {
    if (!isDemoMode()) {
      try {
        await api.post('/notifications/read-all')
      } catch {
        // ignore
      }
    }
    setUnreadCount(0)
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const initial = (user?.full_name?.[0] || 'C').toUpperCase()

  const sidebarContent = (
    <div className="flex h-full flex-col bg-primary text-white">
      <div className="flex items-center justify-between px-5 pt-6 pb-7">
        <button onClick={() => navigate('/dashboard')} className="text-left">
          <ConversaLogo variant="light" size="sm" />
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/dashboard'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-secondary text-white shadow-md shadow-blue-900/40'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              )
            }
          >
            <Icon className="h-4.5 w-4.5 shrink-0" size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 space-y-3">
        {sidebarCardVariant === 'upgrade' ? (
          <div className="rounded-2xl bg-gradient-to-br from-primary-light to-[#1d2e57] p-4 border border-white/10 text-center">
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
              <Crown className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-white">Upgrade to Pro</p>
            <p className="mt-1 text-xs text-slate-300">Unlock unlimited AI coaching sessions</p>
            <button
              onClick={() => navigate('/settings')}
              className="mt-3 w-full rounded-full bg-gradient-to-r from-secondary to-accent py-2 text-xs font-semibold text-white hover:opacity-95 transition"
            >
              View Plans
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-primary-light p-4 border border-white/10 text-center">
            <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-accent/20 text-teal-300">
              <Star className="h-5 w-5 fill-current" />
            </div>
            <p className="text-sm font-bold text-white">Keep Going!</p>
            <p className="mt-1 text-xs text-slate-300">You&apos;re building real confidence.</p>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-slate-400 hover:bg-white/10 hover:text-white transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-primary/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-borderline/70 bg-white/85 backdrop-blur-md px-4 sm:px-8 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-borderline bg-white p-2 text-primary"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-primary truncate">
                {title || `Hello, ${getFirstName(user?.full_name)}!`}
              </h1>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerActions}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-borderline bg-white text-slate-600 hover:text-primary transition"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-borderline bg-white p-4 shadow-elevated z-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-bold text-primary">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-xs font-semibold text-secondary hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            setNotifOpen(false)
                            if (n.action_url) navigate(n.action_url)
                          }}
                          className={cn(
                            'w-full text-left rounded-xl p-3 transition hover:bg-canvas/60',
                            !n.is_read ? 'bg-secondary-soft/40' : 'bg-slate-50/60'
                          )}
                        >
                          <p className="text-xs font-bold text-primary">{n.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigate('/settings')}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow-sm hover:opacity-90 transition"
              title={user?.full_name || 'Profile'}
            >
              {initial}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
