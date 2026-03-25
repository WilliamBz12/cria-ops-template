'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Users, Plus, X, Loader2, CheckCircle, AlertCircle, Shield, Crown, Eye, UserCheck,
} from 'lucide-react';

interface TeamMember {
  id: string;
  user_id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  status: string;
  accepted_at: string | null;
  created_at: string;
}

interface Invitation {
  id: string;
  email: string;
  role: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

const ROLE_CONFIG = {
  owner: { label: 'Dono', icon: Crown, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
  admin: { label: 'Admin', icon: Shield, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
  member: { label: 'Membro', icon: UserCheck, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
  viewer: { label: 'Visualizador', icon: Eye, color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/20' },
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [currentUser, setCurrentUser] = useState<TeamMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<string>('member');
  const [sending, setSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const supabase = createClient();

  useEffect(() => {
    loadTeam();
  }, []);

  async function loadTeam() {
    const { data: { user } } = await supabase.auth.getUser();

    const { data: teamData } = await supabase
      .from('ops_team_members')
      .select('*')
      .order('created_at', { ascending: true });

    if (teamData) {
      setMembers(teamData);
      const me = teamData.find((m: TeamMember) => m.user_id === user?.id);
      if (me) setCurrentUser(me);
    }

    const { data: inviteData } = await supabase
      .from('ops_invitations')
      .select('*')
      .is('accepted_at', null)
      .order('created_at', { ascending: false });

    if (inviteData) setInvitations(inviteData);
    setLoading(false);
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError('');

    // Check if already a member
    if (members.find(m => m.email === inviteEmail)) {
      setError('Este email ja faz parte da equipe');
      setSending(false);
      return;
    }

    const { error: inviteError } = await supabase
      .from('ops_invitations')
      .insert({
        email: inviteEmail,
        role: inviteRole,
        invited_by: currentUser?.user_id,
      });

    if (inviteError) {
      setError(inviteError.message);
    } else {
      setSuccessMsg(`Convite enviado para ${inviteEmail}`);
      setShowInvite(false);
      setInviteEmail('');
      setInviteRole('member');
      loadTeam();
      setTimeout(() => setSuccessMsg(''), 3000);
    }
    setSending(false);
  }

  async function handleRoleChange(memberId: string, newRole: string) {
    await supabase
      .from('ops_team_members')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', memberId);
    loadTeam();
  }

  async function handleRemoveMember(memberId: string, email: string) {
    if (!confirm(`Remover ${email} da equipe?`)) return;
    await supabase.from('ops_team_members').delete().eq('id', memberId);
    loadTeam();
  }

  async function handleCancelInvite(inviteId: string) {
    await supabase.from('ops_invitations').delete().eq('id', inviteId);
    loadTeam();
  }

  const isAdmin = currentUser?.role === 'owner' || currentUser?.role === 'admin';

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Equipe</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Gerencie os membros e permissoes da sua equipe
          </p>
        </div>
        {isAdmin && (
          <Button
            onClick={() => setShowInvite(!showInvite)}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500"
          >
            <Plus className="mr-2 h-4 w-4" />
            Convidar
          </Button>
        )}
      </div>

      {successMsg && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          <CheckCircle className="h-4 w-4 shrink-0" />{successMsg}
        </div>
      )}

      {/* Invite Form */}
      {showInvite && (
        <Card className="border-zinc-800/50 bg-zinc-900/30 mb-6">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-white">Convidar membro</h3>
              <button onClick={() => setShowInvite(false)} className="text-zinc-500 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="flex gap-3 items-end">
              <div className="flex-1 space-y-2">
                <Label className="text-xs text-zinc-400">Email</Label>
                <Input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="colaborador@empresa.com"
                  className="h-10 bg-zinc-800/50 border-zinc-700 text-white"
                  required
                />
              </div>
              <div className="w-40 space-y-2">
                <Label className="text-xs text-zinc-400">Funcao</Label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-white"
                >
                  <option value="admin">Admin</option>
                  <option value="member">Membro</option>
                  <option value="viewer">Visualizador</option>
                </select>
              </div>
              <Button
                type="submit"
                disabled={sending}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enviar'}
              </Button>
            </form>
            {error && (
              <p className="mt-2 text-xs text-red-400 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />{error}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Members */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member) => {
            const config = ROLE_CONFIG[member.role] || ROLE_CONFIG.member;
            const RoleIcon = config.icon;
            return (
              <Card key={member.id} className="border-zinc-800/50 bg-zinc-900/30 group">
                <CardContent className="p-4 flex items-center gap-4">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-zinc-800 text-sm text-zinc-400">
                      {(member.name || member.email).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      {member.name || member.email.split('@')[0]}
                      {member.user_id === currentUser?.user_id && (
                        <span className="ml-2 text-[10px] text-zinc-500">(voce)</span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500 truncate">{member.email}</p>
                  </div>

                  <Badge variant="secondary" className={`text-[10px] border ${config.color}`}>
                    <RoleIcon className="h-3 w-3 mr-1" />
                    {config.label}
                  </Badge>

                  {isAdmin && member.role !== 'owner' && member.user_id !== currentUser?.user_id && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value)}
                        className="h-7 rounded border border-zinc-700 bg-zinc-800 px-2 text-[10px] text-zinc-300"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Membro</option>
                        <option value="viewer">Visualizador</option>
                      </select>
                      <button
                        onClick={() => handleRemoveMember(member.id, member.email)}
                        className="h-7 w-7 flex items-center justify-center rounded text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {/* Pending Invitations */}
          {invitations.length > 0 && (
            <>
              <div className="mt-6 mb-3">
                <h2 className="text-sm font-medium text-zinc-400">Convites pendentes</h2>
              </div>
              {invitations.map((invite) => (
                <Card key={invite.id} className="border-zinc-800/50 bg-zinc-900/20 border-dashed">
                  <CardContent className="p-4 flex items-center gap-4">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-zinc-800/50 text-sm text-zinc-500">
                        {invite.email.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-zinc-400 truncate">{invite.email}</p>
                      <p className="text-[10px] text-zinc-600">
                        Expira em {new Date(invite.expires_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-[10px] border bg-amber-500/10 text-amber-400 border-amber-500/20">
                      Pendente — {invite.role}
                    </Badge>
                    {isAdmin && (
                      <button
                        onClick={() => handleCancelInvite(invite.id)}
                        className="text-zinc-500 hover:text-red-400 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}

      {/* Empty state */}
      {!loading && members.length === 0 && (
        <Card className="border-zinc-800/50 bg-zinc-900/30 py-16 text-center">
          <CardContent>
            <Users className="mx-auto h-12 w-12 text-zinc-600 mb-4" />
            <h3 className="text-lg font-medium text-white">Nenhum membro</h3>
            <p className="mt-2 text-sm text-zinc-400">Convide colaboradores para sua equipe</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
