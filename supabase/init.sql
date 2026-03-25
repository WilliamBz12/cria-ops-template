-- CrIA Ops: Base schema for dynamic modules
-- Run this in your Supabase SQL Editor to initialize the ops system

-- Modules registry: tracks what modules (pages) exist in the dashboard
CREATE TABLE IF NOT EXISTS ops_modules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '📦',
  path TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  table_name TEXT, -- Supabase table that holds this module's data
  config JSONB DEFAULT '{}',
  enabled BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_by TEXT DEFAULT 'agent', -- 'agent' or 'user'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Activity log: agents and users log actions here
CREATE TABLE IF NOT EXISTS ops_activity_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID REFERENCES ops_modules(id) ON DELETE SET NULL,
  actor TEXT NOT NULL, -- agent name or user email
  actor_type TEXT DEFAULT 'agent', -- 'agent' or 'user'
  action TEXT NOT NULL, -- 'created', 'updated', 'deleted', 'note'
  description TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE ops_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_activity_log ENABLE ROW LEVEL SECURITY;

-- Policies: authenticated users can read/write
CREATE POLICY "Authenticated users can read modules"
  ON ops_modules FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert modules"
  ON ops_modules FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update modules"
  ON ops_modules FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can read activity"
  ON ops_activity_log FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert activity"
  ON ops_activity_log FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Service role can do everything (for agents using service_role key)
CREATE POLICY "Service role full access modules"
  ON ops_modules FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access activity"
  ON ops_activity_log FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
