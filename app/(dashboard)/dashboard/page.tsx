'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  Map, MessageSquare, Trophy, Target, ArrowRight, TrendingUp,
  Flame, Zap, Star, Code2, GitBranch, BookOpen, FileText,
  BarChart3, Award, CheckCircle2, Circle, Sparkles, Play,
  Calendar, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuthStore } from '@/store/auth';
import { supabase } from '@/lib/supabase';
import { formatXP, getLevelProgress, getXPForNextLevel, formatRelativeTime, getReadinessColor, getReadinessLabel } from '@/lib/utils';
import { OnboardingModal } from '@/components/dashboard/OnboardingModal';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { Roadmap, RoadmapMilestone, PlacementReadiness, UserBadge, UserQuest } from '@/lib/supabase';

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };

function StatCard({ icon: Icon, label, value, sub, color, trend }: {
  icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub?: string; color: string; trend?: string;
}) {
  return (
    <motion.div variants={fadeInUp} className="stat-card">
      <div className="flex items-start justify-between mb-3">
        <div className={`h-10 w-10 rounded-xl ${color} flex items-center justify-center`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        {trend && (
          <Badge className="text-xs bg-green-500/10 text-green-400 border-green-500/30">
            <TrendingUp className="h-3 w-3 mr-1" />{trend}
          </Badge>
        )}
      </div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </motion.div>
  );
}

export default function StudentDashboard() {
  const { profile } = useAuthStore();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (profile && !profile.onboarding_completed) {
      setShowOnboarding(true);
    }
  }, [profile]);

  const { data: roadmap } = useQuery({
    queryKey: ['active-roadmap', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data } = await supabase.from('roadmaps').select('*').eq('user_id', profile.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data as Roadmap | null;
    },
    enabled: !!profile?.id,
  });

  const { data: milestones } = useQuery({
    queryKey: ['upcoming-milestones', roadmap?.id],
    queryFn: async () => {
      if (!roadmap?.id) return [];
      const { data } = await supabase.from('roadmap_milestones').select('*').eq('roadmap_id', roadmap.id).eq('is_completed', false).order('week_number').limit(3);
      return (data ?? []) as RoadmapMilestone[];
    },
    enabled: !!roadmap?.id,
  });

  const { data: placement } = useQuery({
    queryKey: ['placement-readiness', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return null;
      const { data } = await supabase.from('placement_readiness').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
      return data as PlacementReadiness | null;
    },
    enabled: !!profile?.id,
  });

  const { data: recentBadges } = useQuery({
    queryKey: ['recent-badges', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('user_badges').select('*, badges(*)').eq('user_id', profile.id).order('earned_at', { ascending: false }).limit(5);
      return (data ?? []) as UserBadge[];
    },
    enabled: !!profile?.id,
  });

  const { data: quests } = useQuery({
    queryKey: ['active-quests', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('user_quests').select('*, quests(*)').eq('user_id', profile.id).eq('status', 'active').limit(4);
      return (data ?? []) as UserQuest[];
    },
    enabled: !!profile?.id,
  });

  const { data: xpHistory } = useQuery({
    queryKey: ['xp-history', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('xp_events').select('xp_awarded, created_at').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(30);
      // Group by day for chart
      const byDay: Record<string, number> = {};
      (data ?? []).forEach(({ xp_awarded, created_at }) => {
        const day = new Date(created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        byDay[day] = (byDay[day] ?? 0) + xp_awarded;
      });
      return Object.entries(byDay).slice(0, 7).reverse().map(([day, xp]) => ({ day, xp }));
    },
    enabled: !!profile?.id,
  });

  if (!profile) return null;

  const levelProgress = getLevelProgress(profile.total_xp, profile.current_level);
  const xpToNext = getXPForNextLevel(profile.total_xp, profile.current_level);

  const radarData = placement ? [
    { subject: 'Technical', A: placement.technical_score, fullMark: 100 },
    { subject: 'Projects', A: placement.project_score, fullMark: 100 },
    { subject: 'Resume', A: placement.resume_score, fullMark: 100 },
    { subject: 'GitHub', A: placement.github_score, fullMark: 100 },
    { subject: 'Coding', A: placement.coding_score, fullMark: 100 },
    { subject: 'Comm.', A: placement.communication_score, fullMark: 100 },
  ] : [];

  return (
    <>
      {showOnboarding && <OnboardingModal onClose={() => setShowOnboarding(false)} />}

      <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
        {/* Welcome Header */}
        <motion.div variants={stagger} initial="hidden" animate="visible" className="flex items-start justify-between flex-wrap gap-4">
          <motion.div variants={fadeInUp}>
            <h1 className="text-2xl font-bold mb-1">
              Good {getGreeting()}, {profile.full_name?.split(' ')[0]} 👋
            </h1>
            <p className="text-muted-foreground text-sm">
              {profile.streak_days > 0 ? `You're on a ${profile.streak_days}-day streak! Keep it up.` : "Start your streak by completing today's quests."}
            </p>
          </motion.div>
          <motion.div variants={fadeInUp} className="flex gap-3">
            {!roadmap && (
              <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white btn-glow">
                <Link href="/roadmap"><Sparkles className="h-4 w-4 mr-2" /> Generate Roadmap</Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link href="/mentor"><MessageSquare className="h-4 w-4 mr-2" /> Ask AI Mentor</Link>
            </Button>
          </motion.div>
        </motion.div>

        {/* Level & XP Banner */}
        <motion.div variants={fadeInUp} initial="hidden" animate="visible"
          className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-cyan-500/5 p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-2xl font-black shadow-lg shadow-blue-500/30 flex-shrink-0">
              {profile.current_level}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1 flex-wrap">
                <p className="font-bold text-lg">Level {profile.current_level}</p>
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                  <Zap className="h-3 w-3 mr-1" /> {formatXP(profile.total_xp)} XP
                </Badge>
                {profile.streak_days > 0 && (
                  <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30">
                    🔥 {profile.streak_days} day streak
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full xp-shimmer transition-all duration-700" style={{ width: `${levelProgress}%` }} />
                </div>
                <p className="text-xs text-muted-foreground whitespace-nowrap">{formatXP(xpToNext)} XP to Level {profile.current_level + 1}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Row */}
        <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Target} label="Placement Score" value={`${placement?.overall_score ?? 0}%`} sub={getReadinessLabel(placement?.overall_score ?? 0)} color="bg-gradient-to-br from-green-500 to-emerald-600" trend="+5%" />
          <StatCard icon={GitBranch} label="GitHub Score" value={`${0}/100`} sub="Connect GitHub" color="bg-gradient-to-br from-blue-500 to-blue-600" />
          <StatCard icon={Code2} label="Problems Solved" value="0" sub="Across all platforms" color="bg-gradient-to-br from-violet-500 to-purple-600" />
          <StatCard icon={Trophy} label="Badges Earned" value={`${recentBadges?.length ?? 0}`} sub="Keep earning more" color="bg-gradient-to-br from-amber-500 to-yellow-600" />
        </motion.div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Roadmap Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Active Roadmap */}
            <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Map className="h-5 w-5 text-blue-400" />
                  <h2 className="font-bold">Active Roadmap</h2>
                </div>
                <Button variant="ghost" size="sm" asChild className="text-xs">
                  <Link href="/roadmap">View All <ChevronRight className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              </div>

              {roadmap ? (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-sm">{roadmap.title}</p>
                    <Badge className="text-xs bg-green-500/10 text-green-400 border-green-500/30">Active</Badge>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <Progress value={roadmap.completion_percentage} className="flex-1 h-2" />
                    <span className="text-xs text-muted-foreground">{Math.round(roadmap.completion_percentage)}%</span>
                  </div>
                  <div className="space-y-2">
                    {milestones && milestones.length > 0 ? milestones.map((m) => (
                      <div key={m.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-secondary/50 text-sm">
                        <Circle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <span className="flex-1 truncate">{m.title}</span>
                        <Badge className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/30">Week {m.week_number}</Badge>
                        <Badge className="text-xs bg-amber-500/10 text-amber-400 border-amber-500/30">+{m.xp_reward} XP</Badge>
                      </div>
                    )) : (
                      <p className="text-sm text-muted-foreground text-center py-4">All milestones completed!</p>
                    )}
                  </div>
                  <Button className="w-full mt-3 bg-blue-600/10 text-blue-400 hover:bg-blue-600/20 border border-blue-500/20" asChild>
                    <Link href="/roadmap">View Full Roadmap</Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="h-14 w-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
                    <Sparkles className="h-7 w-7 text-blue-400" />
                  </div>
                  <p className="font-semibold mb-1">No roadmap yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Generate your personalized AI career roadmap to get started.</p>
                  <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Link href="/roadmap"><Sparkles className="h-4 w-4 mr-2" /> Generate My Roadmap</Link>
                  </Button>
                </div>
              )}
            </motion.div>

            {/* XP Activity Chart */}
            {xpHistory && xpHistory.length > 0 && (
              <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-green-400" />
                    <h2 className="font-bold">XP Activity</h2>
                  </div>
                  <Badge className="text-xs bg-green-500/10 text-green-400 border-green-500/30">Last 7 Days</Badge>
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={xpHistory}>
                    <defs>
                      <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="xp" stroke="#3b82f6" strokeWidth={2} fill="url(#xpGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </motion.div>
            )}
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Placement Readiness */}
            <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-green-400" />
                  <h2 className="font-bold">Placement Readiness</h2>
                </div>
                <Button variant="ghost" size="sm" asChild className="text-xs">
                  <Link href="/analytics">Details</Link>
                </Button>
              </div>

              {placement ? (
                <div>
                  <div className="text-center mb-4">
                    <div className="relative h-24 w-24 mx-auto">
                      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="40" fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
                        <circle cx="50" cy="50" r="40" fill="none" stroke={getReadinessColor(placement.overall_score)} strokeWidth="8"
                          strokeDasharray={`${(placement.overall_score / 100) * 251.2} 251.2`} strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <p className="text-xl font-bold">{Math.round(placement.overall_score)}%</p>
                      </div>
                    </div>
                    <p className="font-semibold mt-2" style={{ color: getReadinessColor(placement.overall_score) }}>
                      {getReadinessLabel(placement.overall_score)}
                    </p>
                  </div>

                  <ResponsiveContainer width="100%" height={150}>
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="75%">
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                      <Radar name="Score" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>

                  <Button asChild className="w-full mt-3 bg-green-600/10 text-green-400 hover:bg-green-600/20 border border-green-500/20">
                    <Link href="/analytics">View Full Report</Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-6">
                  <div className="h-14 w-14 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-3">
                    <Target className="h-7 w-7 text-green-400" />
                  </div>
                  <p className="text-sm font-medium mb-1">Not analyzed yet</p>
                  <p className="text-xs text-muted-foreground mb-3">Complete your profile to get your placement score.</p>
                  <Button size="sm" asChild variant="outline">
                    <Link href="/profile">Complete Profile</Link>
                  </Button>
                </div>
              )}
            </motion.div>

            {/* Daily Quests */}
            <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-amber-400" />
                  <h2 className="font-bold">Today&apos;s Quests</h2>
                </div>
                <Button variant="ghost" size="sm" asChild className="text-xs">
                  <Link href="/gamification">All Quests</Link>
                </Button>
              </div>

              {quests && quests.length > 0 ? (
                <div className="space-y-2.5">
                  {quests.map(({ id, quests: quest, status, progress_percentage }) => (
                    <div key={id} className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all ${status === 'completed' ? 'bg-green-500/5 border-green-500/20' : 'bg-secondary/30 border-transparent'}`}>
                      <div className={`h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0 ${status === 'completed' ? 'bg-green-500' : 'border-2 border-border'}`}>
                        {status === 'completed' && <CheckCircle2 className="h-4 w-4 text-white" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium truncate ${status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>{quest?.title}</p>
                        <div className="h-1 bg-secondary rounded-full mt-1.5 overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${status === 'completed' ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${progress_percentage}%` }} />
                        </div>
                      </div>
                      <Badge className="text-xs bg-amber-500/10 text-amber-400 border-amber-500/30 flex-shrink-0">
                        +{quest?.xp_reward}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">No active quests. Check back soon!</p>
                </div>
              )}
            </motion.div>

            {/* Recent Badges */}
            {recentBadges && recentBadges.length > 0 && (
              <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-amber-400" />
                    <h2 className="font-bold">Recent Badges</h2>
                  </div>
                  <Button variant="ghost" size="sm" asChild className="text-xs">
                    <Link href="/gamification">View All</Link>
                  </Button>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {recentBadges.map(({ id, badges: badge, earned_at }) => (
                    <div key={id} className="flex flex-col items-center gap-1 group cursor-pointer">
                      <div className="h-12 w-12 rounded-xl border border-border/50 bg-secondary flex items-center justify-center text-2xl group-hover:scale-110 transition-transform"
                        title={badge?.name}>
                        {badge?.icon}
                      </div>
                      <p className="text-xs text-muted-foreground">{badge?.name?.split(' ')[0]}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Quick Actions */}
            <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-bold mb-3">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { href: '/mentor', icon: MessageSquare, label: 'Ask Mentor', color: 'text-violet-400' },
                  { href: '/interviews', icon: Play, label: 'Mock Interview', color: 'text-green-400' },
                  { href: '/resume', icon: FileText, label: 'Upload Resume', color: 'text-blue-400' },
                  { href: '/gamification', icon: Trophy, label: 'View Leaderboard', color: 'text-amber-400' },
                ].map(({ href, icon: Icon, label, color }) => (
                  <Link key={href} href={href}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border/50 hover:bg-secondary/80 transition-all group">
                    <Icon className={`h-5 w-5 ${color} group-hover:scale-110 transition-transform`} />
                    <span className="text-xs font-medium text-center">{label}</span>
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
