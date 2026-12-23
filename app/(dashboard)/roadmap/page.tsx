'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Map, Sparkles, CheckCircle2, Circle, Lock, ChevronDown, ChevronRight,
  Clock, Zap, BookOpen, Code2, Target, Play, Trophy, Plus, RefreshCw,
  ExternalLink, Star, AlertCircle, TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { generateRoadmap } from '@/lib/gemini';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';
import type { Roadmap, RoadmapMilestone } from '@/lib/supabase';

const MILESTONE_TYPE_CONFIG = {
  learning: { icon: BookOpen, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20', label: 'Learning' },
  project: { icon: Code2, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20', label: 'Project' },
  interview_prep: { icon: Target, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20', label: 'Interview Prep' },
  assessment: { icon: Star, color: 'text-violet-400', bg: 'bg-violet-500/10 border-violet-500/20', label: 'Assessment' },
  deployment: { icon: Play, color: 'text-cyan-400', bg: 'bg-cyan-500/10 border-cyan-500/20', label: 'Deployment' },
};

function MilestoneCard({ milestone, isLocked, onComplete }: {
  milestone: RoadmapMilestone; isLocked: boolean; onComplete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const config = MILESTONE_TYPE_CONFIG[milestone.milestone_type] ?? MILESTONE_TYPE_CONFIG.learning;
  const Icon = config.icon;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border transition-all duration-200 ${
        milestone.is_completed ? 'border-green-500/20 bg-green-500/5' :
        isLocked ? 'border-border/50 bg-card/50 opacity-60' :
        'border-border bg-card hover:border-border/80'
      }`}>
      <div className="flex items-center gap-3 p-4 cursor-pointer" onClick={() => !isLocked && setExpanded(!expanded)}>
        <div className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${config.bg} border`}>
          {milestone.is_completed ? <CheckCircle2 className="h-5 w-5 text-green-400" /> : isLocked ? <Lock className="h-4 w-4 text-muted-foreground" /> : <Icon className={`h-5 w-5 ${config.color}`} />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm">{milestone.title}</p>
            <Badge className={`text-xs ${config.bg} ${config.color} border`}>{config.label}</Badge>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> Week {milestone.week_number}</span>
            <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amber-400" /> +{milestone.xp_reward} XP</span>
            {milestone.skills_covered.length > 0 && <span>{milestone.skills_covered.length} skills</span>}
          </div>
        </div>
        {!isLocked && (
          <div className="flex items-center gap-2 flex-shrink-0">
            {!milestone.is_completed && (
              <Button size="sm" onClick={(e) => { e.stopPropagation(); onComplete(milestone.id); }}
                className="h-7 text-xs bg-green-600/10 text-green-400 hover:bg-green-600/20 border border-green-500/20">
                Mark Done
              </Button>
            )}
            {expanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
          </div>
        )}
      </div>

      <AnimatePresence>
        {expanded && !isLocked && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-4 pb-4 border-t border-border/50 pt-3 space-y-4">
              {milestone.description && <p className="text-sm text-muted-foreground">{milestone.description}</p>}

              {milestone.skills_covered.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">SKILLS COVERED</p>
                  <div className="flex flex-wrap gap-1.5">
                    {milestone.skills_covered.map(s => (
                      <Badge key={s} className="text-xs bg-secondary text-foreground border-border">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(milestone.resources) && milestone.resources.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">RESOURCES</p>
                  <div className="space-y-1.5">
                    {milestone.resources.map((r, i) => (
                      <a key={i} href={r.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors">
                        <ExternalLink className="h-3.5 w-3.5 flex-shrink-0" />
                        {r.title}
                        <Badge className="text-xs bg-secondary border-border capitalize ml-auto">{r.type}</Badge>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(milestone.projects) && milestone.projects.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">PROJECTS</p>
                  <div className="space-y-2">
                    {milestone.projects.map((p, i) => (
                      <div key={i} className="rounded-lg border border-border/50 bg-secondary/30 p-3">
                        <p className="font-medium text-sm">{p.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{p.description}</p>
                        {Array.isArray(p.tech_stack) && p.tech_stack.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {p.tech_stack.map((t: string) => (
                              <Badge key={t} className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20">{t}</Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function RoadmapPage() {
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [selectedPhase, setSelectedPhase] = useState<string>('all');

  const { data: roadmaps, isLoading } = useQuery({
    queryKey: ['roadmaps', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('roadmaps').select('*').eq('user_id', profile.id).order('created_at', { ascending: false });
      return (data ?? []) as Roadmap[];
    },
    enabled: !!profile?.id,
  });

  const activeRoadmap = roadmaps?.find(r => r.status === 'active') ?? roadmaps?.[0] ?? null;

  const { data: milestones } = useQuery({
    queryKey: ['milestones', activeRoadmap?.id],
    queryFn: async () => {
      if (!activeRoadmap?.id) return [];
      const { data } = await supabase.from('roadmap_milestones').select('*').eq('roadmap_id', activeRoadmap.id).order('week_number').order('order_index');
      return (data ?? []) as RoadmapMilestone[];
    },
    enabled: !!activeRoadmap?.id,
  });

  const completeMutation = useMutation({
    mutationFn: async (milestoneId: string) => {
      const { error } = await supabase.from('roadmap_milestones').update({ is_completed: true, completed_at: new Date().toISOString() }).eq('id', milestoneId);
      if (error) throw error;
      // Award XP
      const milestone = milestones?.find(m => m.id === milestoneId);
      if (milestone && profile?.id) {
        await supabase.from('xp_events').insert({ user_id: profile.id, action: `Completed milestone: ${milestone.title}`, category: 'milestone', xp_awarded: milestone.xp_reward });
        await supabase.from('profiles').update({ total_xp: (profile.total_xp ?? 0) + milestone.xp_reward }).eq('id', profile.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['milestones'] });
      queryClient.invalidateQueries({ queryKey: ['active-roadmap'] });
      toast.success('Milestone completed! XP awarded!');
    },
    onError: () => toast.error('Failed to complete milestone'),
  });

  const handleGenerateRoadmap = async () => {
    if (!profile) return;
    setGenerating(true);
    try {
      const aiRoadmap = await generateRoadmap({
        career_goal: profile.career_goal ?? 'Software Engineer',
        current_skills: profile.current_skills ?? [],
        experience_level: profile.experience_level ?? 'beginner',
        study_hours_per_day: profile.study_hours_per_day ?? 2,
        target_companies: profile.target_companies ?? [],
        github_username: profile.github_username ?? undefined,
      });

      const { data: roadmapData, error: roadmapError } = await supabase.from('roadmaps').insert({
        user_id: profile.id,
        title: aiRoadmap.title as string,
        career_goal: profile.career_goal ?? 'Software Engineer',
        description: aiRoadmap.description as string,
        total_weeks: aiRoadmap.total_weeks as number,
        status: 'active',
        ai_generated: true,
        raw_ai_response: aiRoadmap,
      }).select().single();

      if (roadmapError) throw roadmapError;

      const phases = aiRoadmap.phases as Array<{ milestones: Array<Record<string, unknown>> }>;
      const allMilestones = phases.flatMap(phase =>
        phase.milestones.map((m) => ({
          roadmap_id: roadmapData.id,
          user_id: profile.id,
          title: m.title as string,
          description: m.description as string,
          week_number: m.week_number as number,
          milestone_type: m.milestone_type as string,
          resources: m.resources ?? [],
          projects: m.projects ?? [],
          skills_covered: m.skills_covered as string[] ?? [],
          xp_reward: m.xp_reward as number ?? 200,
          order_index: (m.week_number as number) ?? 0,
        }))
      );

      await supabase.from('roadmap_milestones').insert(allMilestones);
      await supabase.from('xp_events').insert({ user_id: profile.id, action: 'Generated AI Roadmap', category: 'milestone', xp_awarded: 200 });
      await supabase.from('profiles').update({ total_xp: (profile.total_xp ?? 0) + 200 }).eq('id', profile.id);

      queryClient.invalidateQueries({ queryKey: ['roadmaps'] });
      queryClient.invalidateQueries({ queryKey: ['active-roadmap'] });
      toast.success('Your AI roadmap is ready!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to generate roadmap');
    } finally {
      setGenerating(false);
    }
  };

  const completedMilestones = milestones?.filter(m => m.is_completed).length ?? 0;
  const totalMilestones = milestones?.length ?? 0;
  const completionPct = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0;

  // Group milestones by phase (week ranges)
  const phaseMap: Record<string, RoadmapMilestone[]> = {};
  milestones?.forEach(m => {
    const phase = `Phase ${Math.ceil(m.week_number / 8)} (Weeks ${Math.ceil(m.week_number / 8) * 8 - 7}-${Math.ceil(m.week_number / 8) * 8})`;
    if (!phaseMap[phase]) phaseMap[phase] = [];
    phaseMap[phase].push(m);
  });

  const filteredMilestones = selectedPhase === 'all' ? milestones ?? [] :
    Object.entries(phaseMap).find(([key]) => key === selectedPhase)?.[1] ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Map className="h-6 w-6 text-blue-400" /> Career Roadmap</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Your personalized AI-generated learning path</p>
        </div>
        <Button onClick={handleGenerateRoadmap} disabled={generating} className="bg-blue-600 hover:bg-blue-700 text-white btn-glow">
          {generating ? (
            <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Generating...</>
          ) : activeRoadmap ? (
            <><RefreshCw className="h-4 w-4 mr-2" />Regenerate</>
          ) : (
            <><Sparkles className="h-4 w-4 mr-2" />Generate My Roadmap</>
          )}
        </Button>
      </div>

      {activeRoadmap ? (
        <>
          {/* Roadmap Overview */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-cyan-500/5 p-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h2 className="font-bold text-xl mb-1">{activeRoadmap.title}</h2>
                <p className="text-muted-foreground text-sm">{activeRoadmap.description}</p>
                <div className="flex items-center gap-4 mt-3 text-sm flex-wrap">
                  <span className="flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" />{activeRoadmap.total_weeks} weeks</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground"><Trophy className="h-4 w-4 text-amber-400" />+{activeRoadmap.xp_reward} XP total</span>
                  <Badge className="bg-green-500/10 text-green-400 border-green-500/20">Active</Badge>
                </div>
              </div>
              <div className="text-center">
                <div className="relative h-20 w-20">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="38" fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#3b82f6" strokeWidth="8"
                      strokeDasharray={`${(completionPct / 100) * 238.76} 238.76`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-lg font-bold">{Math.round(completionPct)}%</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{completedMilestones}/{totalMilestones}</p>
              </div>
            </div>
          </motion.div>

          {/* Phase Filter */}
          {Object.keys(phaseMap).length > 1 && (
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setSelectedPhase('all')}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${selectedPhase === 'all' ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border text-muted-foreground hover:text-foreground'}`}>
                All
              </button>
              {Object.keys(phaseMap).map(phase => (
                <button key={phase} onClick={() => setSelectedPhase(phase)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-all ${selectedPhase === phase ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border text-muted-foreground hover:text-foreground'}`}>
                  {phase}
                </button>
              ))}
            </div>
          )}

          {/* Milestones */}
          <div className="space-y-3">
            {filteredMilestones.map((milestone, index) => {
              const prevCompleted = index === 0 || filteredMilestones[index - 1]?.is_completed;
              return (
                <MilestoneCard key={milestone.id} milestone={milestone} isLocked={false} onComplete={(id) => completeMutation.mutate(id)} />
              );
            })}
          </div>

          {totalMilestones === 0 && !isLoading && (
            <div className="text-center py-12">
              <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Milestones are being loaded...</p>
            </div>
          )}
        </>
      ) : (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-border bg-card p-12 text-center">
          <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-blue-500/20 to-cyan-500/10 border border-blue-500/30 flex items-center justify-center mx-auto mb-6 float-animation">
            <Sparkles className="h-10 w-10 text-blue-400" />
          </div>
          <h2 className="text-2xl font-bold mb-2">No Roadmap Yet</h2>
          <p className="text-muted-foreground max-w-md mx-auto mb-6">
            Generate your personalized AI career roadmap based on your profile, skills, and target companies. Takes only 30 seconds.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-lg mx-auto mb-8 text-sm">
            {[
              { icon: '🎯', text: `Goal: ${profile?.career_goal ?? 'Not set'}` },
              { icon: '⚡', text: `Level: ${profile?.experience_level ?? 'Beginner'}` },
              { icon: '🏢', text: `${profile?.target_companies?.length ?? 0} companies` },
              { icon: '⏰', text: `${profile?.study_hours_per_day ?? 2}h/day` },
            ].map(({ icon, text }) => (
              <div key={text} className="bg-secondary/50 rounded-lg p-2.5 text-xs">{icon} {text}</div>
            ))}
          </div>
          <Button onClick={handleGenerateRoadmap} disabled={generating} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white btn-glow">
            {generating ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Generating...</> : <><Sparkles className="h-5 w-5 mr-2" />Generate My AI Roadmap</>}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
