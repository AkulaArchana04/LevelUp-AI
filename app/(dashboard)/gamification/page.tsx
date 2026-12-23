'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Trophy, Star, Zap, Target, Award, TrendingUp, Crown, Flame,
  Calendar, CheckCircle2, Lock, Clock, Users, Medal, ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { formatXP, getLevelProgress, getXPForNextLevel, getRarityColor, getRarityGradient, formatRelativeTime, formatDate } from '@/lib/utils';
import type { UserBadge, UserQuest, XpEvent, Level } from '@/lib/supabase';

const fadeInUp = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } };
const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } };

function BadgeCard({ userBadge, earned }: { userBadge: UserBadge; earned: boolean }) {
  const badge = userBadge.badges;
  if (!badge) return null;
  return (
    <motion.div variants={fadeInUp}
      className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all duration-200 group ${earned ? `bg-gradient-to-b ${getRarityGradient(badge.rarity)} border-transparent hover:scale-105` : 'bg-secondary/20 border-border/30 opacity-50 grayscale'}`}>
      {earned && (
        <div className="absolute top-2 right-2">
          <div className="h-1.5 w-1.5 rounded-full" style={{ background: getRarityColor(badge.rarity) }} />
        </div>
      )}
      <div className="h-14 w-14 rounded-2xl border border-border/30 bg-background/50 flex items-center justify-center text-3xl transition-transform duration-300 group-hover:scale-110">
        {badge.icon}
      </div>
      <div className="text-center">
        <p className="font-semibold text-sm">{badge.name}</p>
        <p className="text-xs capitalize mt-0.5" style={{ color: earned ? getRarityColor(badge.rarity) : undefined }}>
          {badge.rarity}
        </p>
        {badge.xp_bonus > 0 && <p className="text-xs text-amber-400 mt-0.5">+{badge.xp_bonus} XP</p>}
      </div>
      {earned && userBadge.earned_at && (
        <p className="text-xs text-muted-foreground">{formatDate(userBadge.earned_at)}</p>
      )}
      {!earned && <Lock className="h-4 w-4 text-muted-foreground" />}
    </motion.div>
  );
}

function QuestCard({ quest, onClaim }: { quest: UserQuest; onClaim?: (id: string) => void }) {
  const q = quest.quests;
  if (!q) return null;
  const pct = quest.progress_percentage;
  const typeColors: Record<string, string> = {
    daily: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    weekly: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    monthly: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    seasonal: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
  };
  return (
    <motion.div variants={fadeInUp}
      className={`rounded-xl border p-4 transition-all ${quest.status === 'completed' ? 'border-green-500/20 bg-green-500/5' : 'border-border bg-card hover:border-border/80'}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <p className="font-semibold text-sm">{q.title}</p>
            <Badge className={`text-xs capitalize ${typeColors[q.quest_type] ?? typeColors.daily}`}>{q.quest_type}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{q.description}</p>
        </div>
        <div className="flex-shrink-0 text-right">
          <p className="font-bold text-amber-400 text-sm">+{q.xp_reward}</p>
          <p className="text-xs text-muted-foreground">XP</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Progress value={pct} className="flex-1 h-1.5" />
        <span className="text-xs text-muted-foreground">{Math.round(pct)}%</span>
      </div>
      {quest.status === 'completed' && (
        <div className="flex items-center gap-1.5 mt-2 text-green-400 text-xs">
          <CheckCircle2 className="h-3.5 w-3.5" /> Completed · {formatRelativeTime(quest.completed_at!)}
        </div>
      )}
    </motion.div>
  );
}

export default function GamificationPage() {
  const { profile } = useAuthStore();

  const { data: allBadges } = useQuery({
    queryKey: ['all-badges'],
    queryFn: async () => {
      const { data } = await supabase.from('badges').select('*').eq('is_active', true).order('rarity');
      return data ?? [];
    },
  });

  const { data: userBadges } = useQuery({
    queryKey: ['user-badges', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('user_badges').select('*, badges(*)').eq('user_id', profile.id);
      return (data ?? []) as UserBadge[];
    },
    enabled: !!profile?.id,
  });

  const { data: userQuests } = useQuery({
    queryKey: ['user-quests', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('user_quests').select('*, quests(*)').eq('user_id', profile.id).order('assigned_at', { ascending: false });
      return (data ?? []) as UserQuest[];
    },
    enabled: !!profile?.id,
  });

  const { data: xpEvents } = useQuery({
    queryKey: ['xp-events', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('xp_events').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20);
      return (data ?? []) as XpEvent[];
    },
    enabled: !!profile?.id,
  });

  const { data: leaderboard } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, full_name, avatar_url, total_xp, current_level, streak_days, college_id').order('total_xp', { ascending: false }).limit(15);
      return data ?? [];
    },
  });

  const { data: levels } = useQuery({
    queryKey: ['levels'],
    queryFn: async () => {
      const { data } = await supabase.from('levels').select('*').order('level_number');
      return (data ?? []) as Level[];
    },
  });

  const earnedBadgeIds = new Set(userBadges?.map(ub => ub.badge_id));
  const userRank = leaderboard?.findIndex(u => u.id === profile?.id) ?? -1;
  const levelProgress = getLevelProgress(profile?.total_xp ?? 0, profile?.current_level ?? 1);
  const xpToNext = getXPForNextLevel(profile?.total_xp ?? 0, profile?.current_level ?? 1);
  const currentLevelData = levels?.find(l => l.level_number === (profile?.current_level ?? 1));

  const CATEGORY_COLORS: Record<string, string> = {
    github: 'bg-gray-500/10 text-gray-400', coding: 'bg-blue-500/10 text-blue-400',
    milestone: 'bg-green-500/10 text-green-400', quest: 'bg-amber-500/10 text-amber-400',
    resume: 'bg-cyan-500/10 text-cyan-400', interview: 'bg-violet-500/10 text-violet-400',
    badge: 'bg-rose-500/10 text-rose-400', streak: 'bg-orange-500/10 text-orange-400',
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><Trophy className="h-6 w-6 text-amber-400" /> Achievements & Gamification</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your engineering accomplishments, badges, quests, and leaderboard ranking</p>
      </div>

      {/* Level Banner */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-yellow-500/5 p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-amber-500 to-yellow-500 flex flex-col items-center justify-center text-white shadow-lg shadow-amber-500/30 flex-shrink-0">
            <span className="text-3xl font-black">{profile?.current_level}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <p className="font-bold text-xl">Level {profile?.current_level}</p>
              {currentLevelData && <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30">{currentLevelData.title}</Badge>}
              {(profile?.streak_days ?? 0) > 0 && (
                <Badge className="bg-orange-500/10 text-orange-400 border-orange-500/30">
                  <Flame className="h-3 w-3 mr-1" />{profile?.streak_days} day streak
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mb-2">{formatXP(profile?.total_xp ?? 0)} XP total · {formatXP(xpToNext)} to Level {(profile?.current_level ?? 1) + 1}</p>
            <div className="h-2.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full xp-shimmer" style={{ width: `${levelProgress}%` }} />
            </div>
          </div>
          {userRank >= 0 && (
            <div className="text-center flex-shrink-0">
              <Crown className="h-6 w-6 text-amber-400 mx-auto mb-1" />
              <p className="text-2xl font-bold">#{userRank + 1}</p>
              <p className="text-xs text-muted-foreground">Rank</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Trophy, label: 'Badges Earned', value: userBadges?.length ?? 0, color: 'bg-gradient-to-br from-amber-500 to-yellow-500' },
          { icon: CheckCircle2, label: 'Quests Done', value: userQuests?.filter(q => q.status === 'completed').length ?? 0, color: 'bg-gradient-to-br from-green-500 to-emerald-600' },
          { icon: Zap, label: 'Total XP', value: formatXP(profile?.total_xp ?? 0), color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
          { icon: Flame, label: 'Best Streak', value: `${profile?.streak_days ?? 0}d`, color: 'bg-gradient-to-br from-orange-500 to-red-600' },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="stat-card">
            <div className={`h-10 w-10 rounded-xl ${color} flex items-center justify-center mb-2`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="badges">
        <TabsList className="bg-secondary/50">
          <TabsTrigger value="badges">Badges</TabsTrigger>
          <TabsTrigger value="quests">Quests</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="xp-log">XP Log</TabsTrigger>
          <TabsTrigger value="levels">Levels</TabsTrigger>
        </TabsList>

        <TabsContent value="badges" className="mt-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{earnedBadgeIds.size}/{allBadges?.length ?? 0} badges earned</p>
            </div>
            <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {allBadges?.map(badge => {
                const userBadge = userBadges?.find(ub => ub.badge_id === badge.id);
                const earned = !!userBadge;
                return (
                  <BadgeCard key={badge.id} userBadge={{ ...(userBadge ?? { id: badge.id, user_id: profile?.id ?? '', badge_id: badge.id, earned_at: '' }), badges: badge }} earned={earned} />
                );
              })}
            </motion.div>
          </div>
        </TabsContent>

        <TabsContent value="quests" className="mt-4">
          {userQuests && userQuests.length > 0 ? (
            <motion.div variants={stagger} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {userQuests.map(q => <QuestCard key={q.id} quest={q} />)}
            </motion.div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium">No active quests</p>
              <p className="text-sm text-muted-foreground mt-1">Quests are assigned daily. Check back tomorrow!</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-400" />
              <p className="font-bold">Global Leaderboard</p>
            </div>
            {leaderboard?.map((user, index) => (
              <div key={user.id} className={`flex items-center gap-4 px-4 py-3 border-b border-border/50 last:border-0 transition-colors ${user.id === profile?.id ? 'bg-blue-500/5' : 'hover:bg-secondary/30'}`}>
                <div className="w-8 text-center flex-shrink-0">
                  {index === 0 ? <span className="text-xl">🥇</span> : index === 1 ? <span className="text-xl">🥈</span> : index === 2 ? <span className="text-xl">🥉</span> : <span className="text-muted-foreground text-sm font-mono">#{index + 1}</span>}
                </div>
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {user.full_name?.charAt(0) ?? 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{user.full_name} {user.id === profile?.id && <Badge className="ml-1 text-xs bg-blue-500/10 text-blue-400 border-blue-500/20">You</Badge>}</p>
                  <p className="text-xs text-muted-foreground">Level {user.current_level}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-sm text-amber-400">{formatXP(user.total_xp)} XP</p>
                  {user.streak_days > 0 && <p className="text-xs text-orange-400">🔥 {user.streak_days}d</p>}
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="xp-log" className="mt-4">
          <div className="space-y-2">
            {xpEvents?.map(event => (
              <div key={event.id} className="flex items-center gap-3 p-3 rounded-xl border border-border/50 bg-card hover:bg-secondary/30 transition-colors">
                <div className={`px-2 py-1 rounded-md text-xs font-medium ${CATEGORY_COLORS[event.category] ?? 'bg-secondary text-muted-foreground'}`}>
                  {event.category}
                </div>
                <p className="flex-1 text-sm truncate">{event.action}</p>
                <p className="font-bold text-amber-400 text-sm flex-shrink-0">+{event.xp_awarded} XP</p>
                <p className="text-xs text-muted-foreground flex-shrink-0 hidden sm:block">{formatRelativeTime(event.created_at)}</p>
              </div>
            ))}
            {(!xpEvents || xpEvents.length === 0) && (
              <div className="text-center py-12">
                <Zap className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="font-medium">No XP events yet</p>
                <p className="text-sm text-muted-foreground mt-1">Complete quests, milestones, and activities to earn XP!</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="levels" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {levels?.map(level => {
              const isCurrentLevel = level.level_number === profile?.current_level;
              const isUnlocked = (profile?.current_level ?? 0) >= level.level_number;
              return (
                <div key={level.id} className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${isCurrentLevel ? 'border-amber-500/30 bg-amber-500/5' : isUnlocked ? 'border-green-500/10 bg-green-500/3' : 'border-border/50 opacity-60'}`}>
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl font-black text-white flex-shrink-0" style={{ background: level.color ?? '#3b82f6' }}>
                    {level.level_number}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{level.title}</p>
                      {isCurrentLevel && <Badge className="text-xs bg-amber-500/10 text-amber-400 border-amber-500/30">Current</Badge>}
                      {isUnlocked && !isCurrentLevel && <CheckCircle2 className="h-4 w-4 text-green-400" />}
                    </div>
                    <p className="text-xs text-muted-foreground">{formatXP(level.min_xp)} — {formatXP(level.max_xp)} XP</p>
                  </div>
                  {!isUnlocked && <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
