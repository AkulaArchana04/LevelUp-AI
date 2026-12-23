'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard, Map, MessageSquare, FileText, Trophy, 
  BarChart3, Users, Settings, Bell, Sun, Moon, Menu, X,
  Zap, ChevronLeft, Code2, Target, GitBranch, Award,
  LogOut, User, BookOpen, Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuthStore } from '@/store/auth';
import { useUIStore } from '@/store/ui';
import { formatXP, getLevelProgress } from '@/lib/utils';

const STUDENT_NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/roadmap', icon: Map, label: 'Roadmap' },
  { href: '/mentor', icon: MessageSquare, label: 'AI Mentor' },
  { href: '/gamification', icon: Trophy, label: 'Achievements' },
  { href: '/resume', icon: FileText, label: 'Resume' },
  { href: '/interviews', icon: Target, label: 'Interviews' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/profile', icon: User, label: 'Profile' },
];

const TPO_NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/tpo', icon: Users, label: 'Students' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/profile', icon: User, label: 'Profile' },
];

const ADMIN_NAV = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin', icon: Shield, label: 'Admin Panel' },
  { href: '/tpo', icon: Users, label: 'Users' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/profile', icon: User, label: 'Profile' },
];

function NavItem({ href, icon: Icon, label, active, collapsed }: {
  href: string; icon: React.ComponentType<{ className?: string }>; label: string; active: boolean; collapsed: boolean;
}) {
  return (
    <Link href={href}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative ${
        active ? 'bg-blue-500/15 text-blue-400 font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
      }`}>
      <Icon className={`h-5 w-5 flex-shrink-0 ${active ? 'text-blue-400' : 'group-hover:text-foreground'}`} />
      {!collapsed && <span className="text-sm">{label}</span>}
      {active && !collapsed && <div className="absolute right-3 h-1.5 w-1.5 rounded-full bg-blue-400" />}
      {collapsed && (
        <div className="absolute left-full ml-3 px-2 py-1 bg-popover border border-border rounded-lg text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
          {label}
        </div>
      )}
    </Link>
  );
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { user, profile, signOut } = useAuthStore();
  const { sidebarCollapsed, sidebarOpen, setSidebarCollapsed, setSidebarOpen } = useUIStore();

  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  if (!user || !profile) return null;

  const navItems = profile.role === 'admin' ? ADMIN_NAV : profile.role === 'tpo' ? TPO_NAV : STUDENT_NAV;
  const currentPath = '/' + (pathname.split('/').slice(2).join('/') || 'dashboard');

  const levelProgress = getLevelProgress(profile.total_xp, profile.current_level);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)} />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-50 lg:z-auto flex flex-col border-r border-border bg-card transition-all duration-300 h-full
        ${sidebarCollapsed ? 'w-[70px]' : 'w-64'}`}>
        {/* Logo */}
        <div className={`flex items-center ${sidebarCollapsed ? 'justify-center px-3' : 'gap-2.5 px-4'} py-4 border-b border-border`}>
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-500/25">
            <Zap className="h-5 w-5 text-white" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex items-center justify-between flex-1 min-w-0">
              <span className="font-bold text-lg truncate">LevelUp <span className="text-blue-400">AI</span></span>
              <button onClick={() => setSidebarCollapsed(true)} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-secondary transition-colors ml-1">
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          )}
          {sidebarCollapsed && (
            <button onClick={() => setSidebarCollapsed(false)} className="absolute right-0 top-4 translate-x-full bg-card border border-border rounded-r-lg p-1.5 text-muted-foreground hover:text-foreground transition-colors">
              <Menu className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* User XP Card */}
        {!sidebarCollapsed && (
          <div className="mx-3 mt-3 p-3 rounded-xl bg-gradient-to-br from-blue-500/10 to-cyan-500/5 border border-blue-500/20">
            <div className="flex items-center gap-2.5 mb-2">
              <Avatar className="h-8 w-8">
                <AvatarImage src={profile.avatar_url ?? ''} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs font-bold">
                  {profile.full_name?.charAt(0) ?? 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{profile.full_name}</p>
                <p className="text-xs text-muted-foreground">Level {profile.current_level} · {formatXP(profile.total_xp)} XP</p>
              </div>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full xp-shimmer transition-all duration-700" style={{ width: `${levelProgress}%` }} />
            </div>
          </div>
        )}

        {sidebarCollapsed && (
          <div className="flex justify-center my-3">
            <Avatar className="h-9 w-9">
              <AvatarImage src={profile.avatar_url ?? ''} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs font-bold">
                {profile.full_name?.charAt(0) ?? 'U'}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        {/* Navigation */}
        <nav className={`flex-1 overflow-y-auto py-2 ${sidebarCollapsed ? 'px-2' : 'px-3'} space-y-0.5 scrollbar-thin`}>
          {navItems.map(({ href, icon, label }) => (
            <NavItem key={href} href={href} icon={icon} label={label} active={currentPath === href || (href !== '/dashboard' && currentPath.startsWith(href))} collapsed={sidebarCollapsed} />
          ))}
        </nav>

        {/* Bottom actions */}
        <div className={`border-t border-border py-3 ${sidebarCollapsed ? 'px-2' : 'px-3'} space-y-0.5`}>
          <button onClick={() => signOut().then(() => router.push('/'))}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all text-sm`}>
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {!sidebarCollapsed && 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center px-4 gap-3 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-muted-foreground hover:text-foreground">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          
          {/* Streak */}
          {profile.streak_days > 0 && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <span className="text-base">🔥</span>
              <span className="text-sm font-semibold text-amber-400">{profile.streak_days}</span>
            </div>
          )}

          {/* Theme toggle */}
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Notifications */}
          <button className="h-9 w-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all relative">
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-500" />
          </button>

          {/* Role badge */}
          <Badge className={`text-xs capitalize ${
            profile.role === 'admin' ? 'bg-violet-500/10 text-violet-400 border-violet-500/30' :
            profile.role === 'tpo' ? 'bg-green-500/10 text-green-400 border-green-500/30' :
            'bg-blue-500/10 text-blue-400 border-blue-500/30'
          }`}>
            {profile.role}
          </Badge>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
