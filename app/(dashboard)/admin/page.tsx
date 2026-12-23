'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Shield, Users, Trophy, Map, Zap, Settings, BarChart3, Bell,
  Megaphone, Badge as BadgeIcon, Calendar, Plus, Trash2, AlertTriangle,
  CheckCircle2, TrendingUp, Activity, Database,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { formatXP, formatRelativeTime } from '@/lib/utils';
import { toast } from 'sonner';
import type { Profile } from '@/lib/supabase';

export default function AdminDashboard() {
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [announcement, setAnnouncement] = useState({ title: '', content: '', type: 'general' });
  const [posting, setPosting] = useState(false);

  const { data: allUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(50);
      return (data ?? []) as Profile[];
    },
    enabled: profile?.role === 'admin',
  });

  const { data: announcements } = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: async () => {
      const { data } = await supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(20);
      return data ?? [];
    },
    enabled: profile?.role === 'admin',
  });

  const { data: badges } = useQuery({
    queryKey: ['admin-badges'],
    queryFn: async () => {
      const { data } = await supabase.from('badges').select('*').order('rarity');
      return data ?? [];
    },
    enabled: profile?.role === 'admin',
  });

  const { data: quests } = useQuery({
    queryKey: ['admin-quests'],
    queryFn: async () => {
      const { data } = await supabase.from('quests').select('*').order('quest_type');
      return data ?? [];
    },
    enabled: profile?.role === 'admin',
  });

  const { data: aiUsage } = useQuery({
    queryKey: ['admin-ai-usage'],
    queryFn: async () => {
      const { data } = await supabase.from('ai_usage').select('feature, tokens_used, cost_usd').order('feature');
      const agg: Record<string, { tokens: number; cost: number; calls: number }> = {};
      (data ?? []).forEach((r: Record<string, unknown>) => {
        const f = r.feature as string;
        if (!agg[f]) agg[f] = { tokens: 0, cost: 0, calls: 0 };
        agg[f].tokens += r.tokens_used as number;
        agg[f].cost += r.cost_usd as number;
        agg[f].calls++;
      });
      return Object.entries(agg).map(([feature, stats]) => ({ feature, ...stats }));
    },
    enabled: profile?.role === 'admin',
  });

  const postAnnouncement = async () => {
    if (!announcement.title.trim() || !announcement.content.trim()) return;
    setPosting(true);
    try {
      const { error } = await supabase.from('announcements').insert({
        author_id: profile!.id,
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
      });
      if (error) throw error;
      setAnnouncement({ title: '', content: '', type: 'general' });
      queryClient.invalidateQueries({ queryKey: ['admin-announcements'] });
      toast.success('Announcement posted!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to post');
    } finally {
      setPosting(false);
    }
  };

  const updateRole = async (userId: string, newRole: 'student' | 'tpo' | 'admin') => {
    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
    if (error) toast.error('Failed to update role');
    else { queryClient.invalidateQueries({ queryKey: ['admin-users'] }); toast.success('Role updated'); }
  };

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="p-6 text-center">
        <Shield className="h-12 w-12 text-red-400 mx-auto mb-3" />
        <h2 className="font-bold text-xl">Admin Access Required</h2>
        <p className="text-muted-foreground">This page is restricted to platform administrators.</p>
      </div>
    );
  }

  const studentCount = allUsers?.filter(u => u.role === 'student').length ?? 0;
  const tpoCount = allUsers?.filter(u => u.role === 'tpo').length ?? 0;
  const adminCount = allUsers?.filter(u => u.role === 'admin').length ?? 0;
  const totalTokens = aiUsage?.reduce((s, a) => s + a.tokens, 0) ?? 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Shield className="h-6 w-6 text-violet-400" /> Admin Control Center</h1>
        <p className="text-muted-foreground text-sm">Manage users, content, AI, and platform settings</p>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Users, label: 'Total Users', value: allUsers?.length ?? 0, color: 'from-blue-500 to-blue-600' },
          { icon: CheckCircle2, label: 'Students', value: studentCount, color: 'from-green-500 to-emerald-600' },
          { icon: BarChart3, label: 'TPO Accounts', value: tpoCount, color: 'from-amber-500 to-yellow-600' },
          { icon: Activity, label: 'AI Tokens Used', value: totalTokens.toLocaleString(), color: 'from-violet-500 to-purple-600' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="stat-card">
            <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-2`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
          <TabsTrigger value="badges">Badges</TabsTrigger>
          <TabsTrigger value="quests">Quests</TabsTrigger>
          <TabsTrigger value="ai-usage">AI Usage</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Role</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Level</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">XP</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Joined</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Change Role</th>
                  </tr>
                </thead>
                <tbody>
                  {allUsers?.map(user => (
                    <tr key={user.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold">
                            {user.full_name?.charAt(0) ?? 'U'}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{user.full_name}</p>
                            <p className="text-xs text-muted-foreground">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs capitalize ${user.role === 'admin' ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : user.role === 'tpo' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm">Level {user.current_level}</td>
                      <td className="px-4 py-3 text-sm text-amber-400">{formatXP(user.total_xp)}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{formatRelativeTime(user.created_at)}</td>
                      <td className="px-4 py-3">
                        {user.id !== profile.id && (
                          <Select value={user.role} onValueChange={(v) => updateRole(user.id, v as 'student' | 'tpo' | 'admin')}>
                            <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="student">Student</SelectItem>
                              <SelectItem value="tpo">TPO</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Announcements */}
        <TabsContent value="announcements" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <h3 className="font-bold">Post New Announcement</h3>
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input value={announcement.title} onChange={e => setAnnouncement(a => ({ ...a, title: e.target.value }))} placeholder="Announcement title..." />
              </div>
              <div className="space-y-1.5">
                <Label>Content</Label>
                <Textarea value={announcement.content} onChange={e => setAnnouncement(a => ({ ...a, content: e.target.value }))} placeholder="Write your announcement..." rows={4} />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={announcement.type} onValueChange={v => setAnnouncement(a => ({ ...a, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="system">System Update</SelectItem>
                    <SelectItem value="college">College-specific</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={postAnnouncement} disabled={posting || !announcement.title || !announcement.content} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                {posting ? 'Posting...' : <><Megaphone className="h-4 w-4 mr-2" />Post Announcement</>}
              </Button>
            </div>
            <div className="space-y-3">
              <h3 className="font-bold">Recent Announcements</h3>
              {(announcements ?? []).map((a: Record<string, unknown>) => (
                <div key={a.id as string} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="font-semibold text-sm">{a.title as string}</p>
                    <Badge className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20 capitalize">{a.type as string}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2">{a.content as string}</p>
                  <p className="text-xs text-muted-foreground mt-2">{formatRelativeTime(a.created_at as string)}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Badges */}
        <TabsContent value="badges" className="mt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {(badges ?? []).map((badge: Record<string, unknown>) => (
              <div key={badge.id as string} className="rounded-xl border border-border bg-card p-3 text-center">
                <div className="text-3xl mb-2">{badge.icon as string}</div>
                <p className="text-xs font-semibold">{badge.name as string}</p>
                <p className="text-xs capitalize mt-0.5" style={{ color: badge.rarity === 'legendary' ? '#fbbf24' : badge.rarity === 'epic' ? '#8b5cf6' : badge.rarity === 'rare' ? '#3b82f6' : '#94a3b8' }}>{badge.rarity as string}</p>
                <p className="text-xs text-muted-foreground">+{badge.xp_bonus as number} XP</p>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* Quests */}
        <TabsContent value="quests" className="mt-4">
          <div className="space-y-3">
            {(quests ?? []).map((quest: Record<string, unknown>) => (
              <div key={quest.id as string} className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-sm">{quest.title as string}</p>
                    <Badge className="text-xs capitalize bg-blue-500/10 text-blue-400 border-blue-500/20">{quest.quest_type as string}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{quest.description as string}</p>
                </div>
                <div className="ml-auto flex-shrink-0 text-right">
                  <p className="font-bold text-amber-400 text-sm">+{quest.xp_reward as number} XP</p>
                  <Badge className={`text-xs ${quest.is_active ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-secondary text-muted-foreground'}`}>
                    {quest.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* AI Usage */}
        <TabsContent value="ai-usage" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-4 border-b border-border">
              <p className="font-bold">AI Feature Usage Analytics</p>
              <p className="text-xs text-muted-foreground">Total tokens: {totalTokens.toLocaleString()}</p>
            </div>
            <div className="divide-y divide-border/50">
              {(aiUsage ?? []).map(({ feature, tokens, cost, calls }) => (
                <div key={feature} className="flex items-center gap-4 px-4 py-3">
                  <div className="h-8 w-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
                    <Zap className="h-4 w-4 text-violet-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm capitalize">{feature}</p>
                    <p className="text-xs text-muted-foreground">{calls} API calls</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{tokens.toLocaleString()} tokens</p>
                    <p className="text-xs text-muted-foreground">${cost.toFixed(4)}</p>
                  </div>
                </div>
              ))}
              {(!aiUsage || aiUsage.length === 0) && (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  <Database className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  No AI usage data yet
                </div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
