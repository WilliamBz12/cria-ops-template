'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  LayoutDashboard, LogOut, ChevronRight, Settings, User, Plus,
} from 'lucide-react';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface OpsModule {
  id: string;
  name: string;
  icon: string;
  path: string;
  description: string;
  created_by: string;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [modules, setModules] = useState<OpsModule[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CrIA Ops';

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setUser(user);

      // Load dynamic modules from Supabase
      try {
        const { data } = await supabase
          .from('ops_modules')
          .select('*')
          .eq('enabled', true)
          .order('sort_order', { ascending: true });
        if (data) setModules(data);
      } catch {
        // Table may not exist yet — that's ok
      }

      setLoading(false);
    }
    init();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#09090b]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-purple-500 border-t-transparent" />
      </div>
    );
  }

  const staticNav = [
    { href: '/', label: 'Dashboard', icon: '📊' },
    { href: '/team', label: 'Equipe', icon: '👥' },
  ];

  const allNav = [
    ...staticNav,
    ...modules.map(m => ({ href: `/m/${m.path}`, label: m.name, icon: m.icon })),
  ];

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100">
      {/* Sidebar */}
      <aside className="flex w-[260px] shrink-0 flex-col border-r border-zinc-800/50 bg-zinc-950/50">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 px-5 border-b border-zinc-800/30">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600">
            <span className="text-sm font-bold text-white">C</span>
          </div>
          <span className="text-sm font-semibold text-white">{appName}</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {allNav.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/10 to-indigo-600/10 text-white border border-purple-500/10'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {isActive && <ChevronRight className="h-3 w-3 text-purple-400" />}
              </Link>
            );
          })}

          {/* Separator */}
          {modules.length > 0 && <div className="my-3 border-t border-zinc-800/30" />}

          {/* Settings */}
          <Link
            href="/settings"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all ${
              pathname.startsWith('/settings')
                ? 'bg-gradient-to-r from-purple-600/10 to-indigo-600/10 text-white border border-purple-500/10'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Configuracoes</span>
          </Link>
        </nav>

        {/* User */}
        <div className="border-t border-zinc-800/30 p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-zinc-800 text-xs text-zinc-400">
                {user?.email?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-zinc-300 truncate">{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="text-zinc-500 hover:text-zinc-300 transition-colors"
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-8 py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
