'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  BarChart3, TrendingUp, Target, GitBranch, Code2, FileText,
  Award, Calendar, Zap, Brain, Clock, Activity,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { getReadinessColor, getReadinessLabel, formatXP, formatDate } from '@/lib/utils';
import type { PlacementReadiness, XpEvent } from '@/lib/supabase';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

export default function AnalyticsPage() {
  const { profile } = useAuthStore();

  const { data: placement } = useQuery({
    queryKey: ['placement-readiness', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data } = await supabase.from('placement_readiness').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data as PlacementReadiness | null;
    },
    enabled: !!profile?.id,
  });

  const { data: xpEvents } = useQuery({
    queryKey: ['xp-events-analytics', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('xp_events').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(100);
      return (data ?? []) as XpEvent[];
    },
    enabled: !!profile?.id,
  });

  const { data: roadmaps } = useQuery({
    queryKey: ['roadmaps-analytics', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('roadmaps').select('*, roadmap_milestones(*)').eq('user_id', profile.id);
      return data ?? [];
    },
    enabled: !!profile?.id,
  });

  const { data: interviews } = useQuery({
    queryKey: ['interviews-analytics', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('mock_interviews').select('*').eq('user_id', profile.id).eq('status', 'completed');
      return data ?? [];
    },
    enabled: !!profile?.id,
  });

  const { data: resumes } = useQuery({
    queryKey: ['resumes-analytics', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('resumes').select('*').eq('user_id', profile.id);
      return data ?? [];
    },
    enabled: !!profile?.id,
  });

  // Compute chart data from XP events
  const xpByCategory = xpEvents?.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + e.xp_awarded;
    return acc;
  }, {} as Record<string, number>);

  const xpPieData = Object.entries(xpByCategory ?? {}).map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }));

  const xpTimeline: Record<string, number> = {};
  xpEvents?.forEach(e => {
    const day = new Date(e.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    xpTimeline[day] = (xpTimeline[day] ?? 0) + e.xp_awarded;
  });
  const xpChartData = Object.entries(xpTimeline).slice(0, 14).reverse().map(([day, xp]) => ({ day, xp }));

  const radarData = placement ? [
    { subject: 'Technical', A: placement.technical_score },
    { subject: 'Projects', A: placement.project_score },
    { subject: 'Resume', A: placement.resume_score },
    { subject: 'GitHub', A: placement.github_score },
    { subject: 'Coding', A: placement.coding_score },
    { subject: 'Communication', A: placement.communication_score },
  ] : [];

  const interviewScores = interviews?.map((i: Record<string, unknown>) => ({ date: formatDate(i.created_at as string), score: Math.round(i.overall_score as number), type: (i.interview_type as string) })) ?? [];
  const avgInterviewScore = interviewScores.length > 0 ? Math.round(interviewScores.reduce((s, i) => s + i.score, 0) / interviewScores.length) : 0;
  const bestAts = resumes?.reduce((max, r) => Math.max(max, r.ats_score ?? 0), 0) ?? 0;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><BarChart3 className="h-6 w-6 text-blue-400" /> Analytics Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Your complete career intelligence overview</p>
        </div>
        <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-sm">
          <Zap className="h-3 w-3 mr-1" /> Level {profile?.current_level} · {formatXP(profile?.total_xp ?? 0)} XP
        </Badge>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Target, label: 'Placement Score', value: `${Math.round(placement?.overall_score ?? 0)}%`, sub: getReadinessLabel(placement?.overall_score ?? 0), color: 'from-green-500 to-emerald-600' },
          { icon: Brain, label: 'Avg Interview Score', value: `${avgInterviewScore}%`, sub: `${interviewScores.length} sessions`, color: 'from-violet-500 to-purple-600' },
          { icon: FileText, label: 'Best ATS Score', value: `${bestAts}/100`, sub: `${resumes?.length ?? 0} resumes`, color: 'from-cyan-500 to-teal-600' },
          { icon: TrendingUp, label: 'Total XP Earned', value: formatXP(profile?.total_xp ?? 0), sub: `Level ${profile?.current_level}`, color: 'from-amber-500 to-yellow-600' },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="stat-card">
            <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-xs text-muted-foreground">{sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Placement Radar */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-green-400" />
            <h2 className="font-bold">Placement Readiness</h2>
          </div>
          {placement ? (
            <div>
              <div className="text-center mb-3">
                <p className="text-4xl font-bold" style={{ color: getReadinessColor(placement.overall_score) }}>
                  {Math.round(placement.overall_score)}%
                </p>
                <p className="text-sm text-muted-foreground" style={{ color: getReadinessColor(placement.overall_score) }}>
                  {getReadinessLabel(placement.overall_score)}
                </p>
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                  <Radar dataKey="A" stroke="#22c55e" fill="#22c55e" fillOpacity={0.15} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
              <div className="mt-3 space-y-1.5">
                {radarData.map(({ subject, A }) => (
                  <div key={subject} className="flex items-center gap-2 text-xs">
                    <span className="w-20 text-muted-foreground">{subject}</span>
                    <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${A}%`, background: getReadinessColor(A) }} />
                    </div>
                    <span className="w-8 text-right font-medium">{Math.round(A)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <Target className="h-10 w-10 mx-auto mb-3 opacity-40" />
              Complete your profile to see placement readiness
            </div>
          )}
        </div>

        {/* XP Timeline */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-blue-400" />
            <h2 className="font-bold">XP Activity Timeline</h2>
          </div>
          {xpChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={xpChartData}>
                <defs>
                  <linearGradient id="xpAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="xp" stroke="#3b82f6" strokeWidth={2} fill="url(#xpAreaGrad)" name="XP Earned" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-52 text-muted-foreground text-sm">
              No XP activity yet. Complete quests and milestones!
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* XP by Category */}
        {xpPieData.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Award className="h-5 w-5 text-amber-400" />
              <h2 className="font-bold">XP Sources Breakdown</h2>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={xpPieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {xpPieData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Interview Performance */}
        {interviewScores.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="h-5 w-5 text-violet-400" />
              <h2 className="font-bold">Interview Performance</h2>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={interviewScores}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="type" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="score" fill="#8b5cf6" radius={[4, 4, 0, 0]} name="Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Roadmap Progress */}
      {roadmaps && roadmaps.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-400" /> Roadmap Progress
          </h2>
          <div className="space-y-4">
            {(roadmaps as Array<Record<string, unknown>>).map(r => {
              const milestones = r.roadmap_milestones as Array<{ is_completed: boolean }>;
              const total = milestones?.length ?? 0;
              const done = milestones?.filter(m => m.is_completed).length ?? 0;
              const pct = total > 0 ? (done / total) * 100 : 0;
              return (
                <div key={r.id as string}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm">{r.title as string}</p>
                      <p className="text-xs text-muted-foreground">{done}/{total} milestones · {r.total_weeks} weeks</p>
                    </div>
                    <span className="font-bold text-sm text-blue-400">{Math.round(pct)}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
