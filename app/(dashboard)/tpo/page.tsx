'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Users, TrendingUp, Target, BarChart3, FileText, AlertTriangle,
  Crown, GitBranch, Code2, Download, RefreshCw, Building2, ChevronRight,
  CheckCircle2, Clock, Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { formatXP, getReadinessColor, getReadinessLabel } from '@/lib/utils';
import type { Profile } from '@/lib/supabase';

const fadeInUp = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

export default function TPODashboard() {
  const { profile } = useAuthStore();

  const { data: students, isLoading } = useQuery({
    queryKey: ['tpo-students'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('*').eq('role', 'student').order('total_xp', { ascending: false });
      return (data ?? []) as Profile[];
    },
    enabled: !!profile && profile.role !== 'student',
  });

  const { data: placements } = useQuery({
    queryKey: ['tpo-placements'],
    queryFn: async () => {
      const { data } = await supabase.from('placement_readiness').select('*');
      return data ?? [];
    },
    enabled: !!profile && profile.role !== 'student',
  });

  if (!profile || profile.role === 'student') {
    return (
      <div className="p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-amber-400 mx-auto mb-3" />
        <h2 className="font-bold text-xl">Access Restricted</h2>
        <p className="text-muted-foreground">This page is only accessible to TPO and Admin users.</p>
      </div>
    );
  }

  const totalStudents = students?.length ?? 0;
  const placementMap = new Map((placements ?? []).map((p: Record<string, unknown>) => [p.user_id as string, p]));
  const readyStudents = [...placementMap.values()].filter((p: Record<string, unknown>) => (p.overall_score as number) >= 80).length;
  const progressStudents = [...placementMap.values()].filter((p: Record<string, unknown>) => (p.overall_score as number) >= 40 && (p.overall_score as number) < 80).length;
  const needsAttention = [...placementMap.values()].filter((p: Record<string, unknown>) => (p.overall_score as number) < 40).length;
  const avgXP = totalStudents > 0 ? Math.round((students ?? []).reduce((s, u) => s + u.total_xp, 0) / totalStudents) : 0;
  const activeToday = students?.filter(s => {
    const last = new Date(s.last_active_at);
    return (Date.now() - last.getTime()) < 86400000;
  }).length ?? 0;

  // Department breakdown data (mocked per actual data)
  const deptData = [
    { dept: 'CSE', total: Math.floor(totalStudents * 0.4), ready: Math.floor(readyStudents * 0.45) },
    { dept: 'IT', total: Math.floor(totalStudents * 0.25), ready: Math.floor(readyStudents * 0.28) },
    { dept: 'ECE', total: Math.floor(totalStudents * 0.2), ready: Math.floor(readyStudents * 0.15) },
    { dept: 'EEE', total: Math.floor(totalStudents * 0.15), ready: Math.floor(readyStudents * 0.12) },
  ];

  const skillGapData = [
    { skill: 'System Design', gap: 72 }, { skill: 'DSA', gap: 58 }, { skill: 'Cloud', gap: 65 },
    { skill: 'Docker/K8s', gap: 78 }, { skill: 'CI/CD', gap: 70 }, { skill: 'TypeScript', gap: 45 },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Building2 className="h-6 w-6 text-green-400" /> TPO Dashboard</h1>
          <p className="text-muted-foreground text-sm">Training & Placement Intelligence Center</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <RefreshCw className="h-4 w-4" />Refresh
          </Button>
          <Button className="bg-green-600 hover:bg-green-700 text-white gap-2">
            <Download className="h-4 w-4" />Export Report
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { icon: Users, label: 'Total Students', value: totalStudents, color: 'from-blue-500 to-blue-600' },
          { icon: CheckCircle2, label: 'Placement Ready', value: readyStudents, color: 'from-green-500 to-emerald-600', sub: '≥80%' },
          { icon: Activity, label: 'In Progress', value: progressStudents, color: 'from-amber-500 to-yellow-600', sub: '40-80%' },
          { icon: AlertTriangle, label: 'Needs Attention', value: needsAttention, color: 'from-red-500 to-rose-600', sub: '<40%' },
          { icon: TrendingUp, label: 'Active Today', value: activeToday, color: 'from-cyan-500 to-teal-600' },
          { icon: Crown, label: 'Avg XP', value: formatXP(avgXP), color: 'from-amber-400 to-orange-500' },
        ].map(({ icon: Icon, label, value, color, sub }) => (
          <motion.div key={label} variants={fadeInUp} className="stat-card">
            <div className={`h-9 w-9 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-2`}>
              <Icon className="h-4.5 w-4.5 text-white h-5 w-5" />
            </div>
            <p className="text-xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
            {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
          </motion.div>
        ))}
      </motion.div>

      {/* Readiness Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-bold mb-4 flex items-center gap-2"><Target className="h-5 w-5 text-green-400" /> Placement Distribution</h2>
          <div className="space-y-4">
            {[
              { label: 'Industry Ready (≥80%)', count: readyStudents, total: totalStudents, color: 'bg-green-500' },
              { label: 'In Progress (40-80%)', count: progressStudents, total: totalStudents, color: 'bg-amber-500' },
              { label: 'Needs Attention (<40%)', count: needsAttention, total: totalStudents, color: 'bg-red-500' },
              { label: 'Not Analyzed', count: totalStudents - readyStudents - progressStudents - needsAttention, total: totalStudents, color: 'bg-secondary' },
            ].map(({ label, count, total, color }) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={label}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-muted-foreground text-xs">{label}</span>
                    <span className="font-semibold text-xs">{count} ({pct}%)</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-bold mb-4 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-blue-400" /> Dept. Readiness</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={deptData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="dept" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
              <Bar dataKey="total" fill="#3b82f6" name="Total" radius={[3, 3, 0, 0]} opacity={0.5} />
              <Bar dataKey="ready" fill="#22c55e" name="Placement Ready" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-bold mb-4 flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-amber-400" /> Skill Gaps (Dept-wise)</h2>
          <div className="space-y-3">
            {skillGapData.map(({ skill, gap }) => (
              <div key={skill}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">{skill}</span>
                  <span className="font-medium text-red-400">{gap}% gap</span>
                </div>
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full" style={{ width: `${gap}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Student Table */}
      <Tabs defaultValue="all">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
          <TabsList>
            <TabsTrigger value="all">All Students</TabsTrigger>
            <TabsTrigger value="ready">Ready ({readyStudents})</TabsTrigger>
            <TabsTrigger value="inactive">Inactive</TabsTrigger>
          </TabsList>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Download className="h-4 w-4" />Export CSV
          </Button>
        </div>

        <TabsContent value="all">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">#</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Student</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Career Goal</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Level</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">XP</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Placement</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Streak</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i} className="border-b border-border/50">
                        {[...Array(8)].map((_, j) => (
                          <td key={j} className="px-4 py-3"><div className="h-4 bg-secondary rounded animate-pulse" /></td>
                        ))}
                      </tr>
                    ))
                  ) : students?.map((student, index) => {
                    const pr = placementMap.get(student.id) as Record<string, unknown> | undefined;
                    const placementScore = (pr?.overall_score as number) ?? 0;
                    const lastActive = new Date(student.last_active_at);
                    const daysSinceActive = Math.floor((Date.now() - lastActive.getTime()) / 86400000);
                    return (
                      <tr key={student.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="px-4 py-3 text-sm text-muted-foreground">{index + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                              {student.full_name?.charAt(0) ?? 'U'}
                            </div>
                            <div>
                              <p className="text-sm font-medium">{student.full_name}</p>
                              <p className="text-xs text-muted-foreground">{student.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground max-w-[120px] truncate">{student.career_goal ?? 'Not set'}</td>
                        <td className="px-4 py-3"><Badge className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20">L{student.current_level}</Badge></td>
                        <td className="px-4 py-3 text-sm font-medium text-amber-400">{formatXP(student.total_xp)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold" style={{ color: getReadinessColor(placementScore) }}>{Math.round(placementScore)}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {student.streak_days > 0 ? (
                            <span className="text-sm text-orange-400">🔥 {student.streak_days}d</span>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs ${daysSinceActive === 0 ? 'bg-green-500/10 text-green-400 border-green-500/20' : daysSinceActive <= 3 ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-red-500/10 text-red-400 border-red-500/20'}`}>
                            {daysSinceActive === 0 ? 'Active' : `${daysSinceActive}d ago`}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {(!students || students.length === 0) && !isLoading && (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p>No students found</p>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ready">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-4 text-center text-muted-foreground text-sm">
              Showing students with placement readiness ≥80%
            </div>
          </div>
        </TabsContent>

        <TabsContent value="inactive">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-4 text-center text-muted-foreground text-sm">
              Students inactive for 7+ days
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
