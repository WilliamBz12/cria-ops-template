'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Settings, Database, Globe } from 'lucide-react';

export default function SettingsPage() {
  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CrIA Ops';

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Configuracoes</h1>
        <p className="mt-1 text-sm text-zinc-400">Gerencie as configuracoes do {appName}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-zinc-800/50 bg-zinc-900/30">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-500/10">
                <Database className="h-4 w-4 text-purple-400" />
              </div>
              <h3 className="text-sm font-medium text-white">Supabase</h3>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              O banco de dados e autenticacao sao gerenciados pelo Supabase.
              Acesse o dashboard do Supabase para gerenciar tabelas, usuarios e configuracoes.
            </p>
            <a
              href={process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('.supabase.co', '') ? `https://supabase.com/dashboard` : '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-3 text-xs text-purple-400 hover:text-purple-300 transition-colors"
            >
              <Globe className="h-3 w-3" /> Abrir Supabase Dashboard
            </a>
          </CardContent>
        </Card>

        <Card className="border-zinc-800/50 bg-zinc-900/30">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/10">
                <Settings className="h-4 w-4 text-indigo-400" />
              </div>
              <h3 className="text-sm font-medium text-white">Modulos</h3>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Os modulos sao criados e gerenciados pelos seus agentes CrIA.
              Peca ao agente para criar novos modulos, alterar configuracoes ou
              conectar novas integracoes.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
