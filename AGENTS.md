<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# CrIA Ops Template — Agent Instructions

## What This Project Is

This is a **CrIA Ops** instance — a dynamic company operations dashboard built with Next.js + Supabase.
The dashboard starts empty and YOU (the agent) build it by creating modules, tables, pages, and integrations.

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **UI**: Tailwind CSS + shadcn/ui components
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth
- **Styling**: Dark theme, zinc/purple palette

## Project Structure

```
src/
├── app/
│   ├── (dashboard)/          # Authenticated layout with dynamic sidebar
│   │   ├── layout.tsx        # Sidebar reads modules from ops_modules table
│   │   ├── page.tsx          # Dashboard home (empty state or module grid)
│   │   ├── m/[slug]/page.tsx # Dynamic module page renderer
│   │   └── settings/page.tsx # Settings page
│   ├── login/page.tsx        # Login/Signup with Supabase Auth
│   └── auth/callback/route.ts
├── lib/
│   └── supabase/             # Supabase client (browser, server, middleware)
├── components/ui/            # shadcn components
└── middleware.ts              # Auth middleware
supabase/
└── init.sql                  # Base schema (ops_modules + ops_activity_log)
```

## How Dynamic Modules Work

The sidebar and dashboard are driven by the `ops_modules` table in Supabase:

```sql
INSERT INTO ops_modules (name, icon, path, description, table_name)
VALUES ('CRM', '🤝', 'crm', 'Pipeline de vendas', 'crm_deals');
```

The dynamic page at `/m/[slug]` reads data from whatever `table_name` the module points to and renders it as a table. You can customize this by editing the page component.

## How To Create a New Module

### Step 1: Create the data table in Supabase

```sql
CREATE TABLE crm_deals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT,
  value NUMERIC DEFAULT 0,
  stage TEXT DEFAULT 'lead',
  owner TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE crm_deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated access" ON crm_deals
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

### Step 2: Register the module

```sql
INSERT INTO ops_modules (name, icon, path, description, table_name, sort_order)
VALUES ('CRM', '🤝', 'crm', 'Pipeline de vendas e oportunidades', 'crm_deals', 1);
```

### Step 3: (Optional) Create a custom page

If the default table view isn't enough, create a custom page component:

```
src/app/(dashboard)/m/crm/page.tsx
```

This will override the dynamic `[slug]` page for the `crm` path.

## How To Add Data (Agent)

Use Supabase CLI or the service_role API key:

```bash
supabase db execute "INSERT INTO crm_deals (name, company, value, stage) VALUES ('Deal A', 'Acme', 5000, 'proposal')"
```

Or via the Supabase REST API:

```bash
curl -X POST 'https://YOUR_PROJECT.supabase.co/rest/v1/crm_deals' \
  -H "apikey: SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Deal A","company":"Acme","value":5000,"stage":"proposal"}'
```

## Log Activity

Always log important actions to `ops_activity_log`:

```sql
INSERT INTO ops_activity_log (actor, actor_type, action, description, module_id)
VALUES ('agent-vendas', 'agent', 'created', 'Criou novo deal: Acme Corp - R$5000', '<module_uuid>');
```

## Design Guidelines

- **Theme**: Dark (bg-[#09090b], zinc-800 borders, zinc-900 cards)
- **Accent**: Purple/Indigo gradient (from-purple-600 to-indigo-600)
- **Components**: Use shadcn/ui (Card, Button, Input, Badge, Tabs, etc.)
- **Layout**: Sidebar 260px, main content max-w-6xl with px-8 py-8
- **Text**: White for headings, zinc-400 for descriptions, zinc-500 for secondary

## Module Ideas

Agents can create any of these:

- **CRM**: Pipeline de vendas, contatos, empresas
- **Projetos**: Board Kanban, tarefas, timeline
- **Financeiro**: Fluxo de caixa, contas a pagar/receber
- **RH**: Colaboradores, ferias, ponto
- **Documentos**: Templates, contratos, propostas
- **Suporte**: Tickets, FAQ, base de conhecimento
- **Marketing**: Campanhas, leads, metricas
- **Estoque**: Produtos, movimentacoes, fornecedores

## Security Rules

- Never expose the `service_role` key in client-side code
- Always use RLS policies on new tables
- Don't delete or modify the `ops_modules` or `ops_activity_log` tables
- Log all significant actions to the activity log
- Use the `anon` key for client-side, `service_role` for agent operations
