'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, ArrowRight, Zap, Brain, Blocks } from 'lucide-react';

interface OpsModule {
  id: string;
  name: string;
  icon: string;
  path: string;
  description: string;
}

export default function DashboardPage() {
  const [modules, setModules] = useState<OpsModule[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const appName = process.env.NEXT_PUBLIC_APP_NAME || 'CrIA Ops';

  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase
          .from('ops_modules')
          .select('*')
          .eq('enabled', true)
          .order('sort_order', { ascending: true });
        if (data) setModules(data);
      } catch {
        // Table doesn't exist yet
      }
      setLoading(false);
    }
    load();
  }, []);

  // Empty state — fresh install
  if (!loading && modules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center">
        <div className="relative">
          <div className="absolute inset-0 blur-3xl opacity-20 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/10">
            <Sparkles className="h-12 w-12 text-purple-400" />
          </div>
        </div>

        <h1 className="mt-8 text-3xl font-bold text-white">
          Vamos comecar!
        </h1>
        <p className="mt-3 max-w-md text-zinc-400 leading-relaxed">
          Seu {appName} esta pronto. Use seus agentes CrIA para comecar a construir
          sua central de operacoes.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3 max-w-2xl w-full">
          <Card className="border-zinc-800/50 bg-zinc-900/30 hover:border-purple-500/20 transition-all group cursor-default">
            <CardContent className="p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                <Brain className="h-5 w-5 text-purple-400" />
              </div>
              <h3 className="mt-3 text-sm font-medium text-white">Converse com seus agentes</h3>
              <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
                Peca para o agente criar um CRM, board, ou qualquer modulo
              </p>
            </CardContent>
          </Card>

          <Card className="border-zinc-800/50 bg-zinc-900/30 hover:border-purple-500/20 transition-all group cursor-default">
            <CardContent className="p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 group-hover:bg-indigo-500/20 transition-colors">
                <Blocks className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="mt-3 text-sm font-medium text-white">Modulos sob demanda</h3>
              <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
                Os agentes criam tabelas, paginas e automacoes pra voce
              </p>
            </CardContent>
          </Card>

          <Card className="border-zinc-800/50 bg-zinc-900/30 hover:border-purple-500/20 transition-all group cursor-default">
            <CardContent className="p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 group-hover:bg-violet-500/20 transition-colors">
                <Zap className="h-5 w-5 text-violet-400" />
              </div>
              <h3 className="mt-3 text-sm font-medium text-white">Tudo conectado</h3>
              <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
                Integre com ferramentas externas via APIs e MCPs
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 rounded-xl border border-zinc-800/50 bg-zinc-900/20 px-6 py-4 max-w-lg">
          <p className="text-xs text-zinc-500">
            <span className="text-purple-400 font-medium">Dica:</span> Volte ao CrIA e peca ao seu agente:
            &ldquo;Crie um CRM no meu Ops com pipeline de vendas&rdquo; — ele vai criar as tabelas no Supabase
            e as paginas aqui automaticamente.
          </p>
        </div>
      </div>
    );
  }

  // Dashboard with modules
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Visao geral das suas operacoes
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((mod) => (
          <a key={mod.id} href={`/m/${mod.path}`}>
            <Card className="border-zinc-800/50 bg-zinc-900/30 hover:border-purple-500/20 hover:shadow-lg hover:shadow-purple-500/5 transition-all group cursor-pointer">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{mod.icon}</span>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-white truncate">{mod.name}</h3>
                    <p className="text-[11px] text-zinc-500 truncate">{mod.description}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-purple-400 transition-colors" />
                </div>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
