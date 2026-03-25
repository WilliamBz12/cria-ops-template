'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, AlertCircle } from 'lucide-react';

interface OpsModule {
  id: string;
  name: string;
  icon: string;
  path: string;
  description: string;
  table_name: string;
  config: Record<string, any>;
}

export default function DynamicModulePage() {
  const { slug } = useParams<{ slug: string }>();
  const [module_, setModule] = useState<OpsModule | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      // Get module info
      const { data: mod } = await supabase
        .from('ops_modules')
        .select('*')
        .eq('path', slug)
        .single();

      if (!mod) {
        setError('Modulo nao encontrado');
        setLoading(false);
        return;
      }
      setModule(mod);

      // Get data from the module's table
      if (mod.table_name) {
        try {
          const { data: rows, error: fetchError } = await supabase
            .from(mod.table_name)
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);

          if (fetchError) {
            setError(`Erro ao carregar dados: ${fetchError.message}`);
          } else if (rows && rows.length > 0) {
            setData(rows);
            // Extract columns from first row, excluding internal fields
            const excludeFields = ['id', 'created_at', 'updated_at', 'user_id'];
            setColumns(Object.keys(rows[0]).filter(k => !excludeFields.includes(k)));
          }
        } catch (e: any) {
          setError(`Tabela ${mod.table_name} nao encontrada`);
        }
      }

      setLoading(false);
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <AlertCircle className="h-12 w-12 text-zinc-600 mb-4" />
        <h2 className="text-lg font-medium text-white">{error}</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Peca ao seu agente para configurar este modulo
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{module_?.icon}</span>
          <div>
            <h1 className="text-2xl font-bold text-white">{module_?.name}</h1>
            <p className="mt-1 text-sm text-zinc-400">{module_?.description}</p>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <Card className="border-zinc-800/50 bg-zinc-900/30 py-16 text-center">
          <CardContent>
            <p className="text-zinc-400">Nenhum dado ainda</p>
            <p className="mt-2 text-xs text-zinc-600">
              Use seus agentes para alimentar este modulo
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-zinc-800/50 bg-zinc-900/30 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800/50">
                  {columns.map((col) => (
                    <th key={col} className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {col.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={row.id || i} className="border-b border-zinc-800/30 hover:bg-zinc-800/20 transition-colors">
                    {columns.map((col) => (
                      <td key={col} className="px-4 py-3 text-sm text-zinc-300 max-w-xs truncate">
                        {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
