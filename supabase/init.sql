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

-- ============================================================
-- TEAM MEMBERS & PERMISSIONS
-- ============================================================

-- Roles: owner (full access), admin (manage users + modules), member (use modules), viewer (read-only)
CREATE TYPE user_role AS ENUM ('owner', 'admin', 'member', 'viewer');

-- Team members: links Supabase auth users to roles
CREATE TABLE IF NOT EXISTS ops_team_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  role user_role DEFAULT 'member',
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMPTZ DEFAULT now(),
  accepted_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active', -- 'active', 'invited', 'disabled'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

-- Invitations: pending invites for people not yet signed up
CREATE TABLE IF NOT EXISTS ops_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  role user_role DEFAULT 'member',
  invited_by UUID REFERENCES auth.users(id),
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  expires_at TIMESTAMPTZ DEFAULT (now() + interval '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Module permissions: per-module access control (optional, overrides role)
CREATE TABLE IF NOT EXISTS ops_module_permissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id UUID NOT NULL REFERENCES ops_modules(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission TEXT DEFAULT 'read', -- 'read', 'write', 'admin', 'none'
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(module_id, user_id)
);

-- Enable RLS
ALTER TABLE ops_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ops_module_permissions ENABLE ROW LEVEL SECURITY;

-- Team members policies
CREATE POLICY "Team members can read team"
  ON ops_team_members FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage team"
  ON ops_team_members FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ops_team_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- Invitations policies
CREATE POLICY "Admins can manage invitations"
  ON ops_invitations FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ops_team_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Anyone can read their own invitation"
  ON ops_invitations FOR SELECT TO authenticated
  USING (email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Module permissions policies
CREATE POLICY "Team can read module permissions"
  ON ops_module_permissions FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage module permissions"
  ON ops_module_permissions FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ops_team_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

-- ============================================================
-- SERVICE ROLE (full access for agents)
-- ============================================================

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

CREATE POLICY "Service role full access team"
  ON ops_team_members FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access invitations"
  ON ops_invitations FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role full access module permissions"
  ON ops_module_permissions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================
-- AUTO-REGISTER FIRST USER AS OWNER
-- ============================================================

-- Trigger: when a user signs up, auto-add as team member
-- First user becomes owner, subsequent users become members
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  team_count INTEGER;
  new_role user_role;
BEGIN
  SELECT COUNT(*) INTO team_count FROM ops_team_members;

  IF team_count = 0 THEN
    new_role := 'owner';
  ELSE
    -- Check if there's a pending invitation
    IF EXISTS (SELECT 1 FROM ops_invitations WHERE email = NEW.email AND accepted_at IS NULL) THEN
      SELECT role INTO new_role FROM ops_invitations WHERE email = NEW.email AND accepted_at IS NULL LIMIT 1;
      UPDATE ops_invitations SET accepted_at = now() WHERE email = NEW.email AND accepted_at IS NULL;
    ELSE
      new_role := 'member';
    END IF;
  END IF;

  INSERT INTO ops_team_members (user_id, email, name, role, status, accepted_at)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)), new_role, 'active', now());

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on auth.users
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
