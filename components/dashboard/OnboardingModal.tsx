'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, ArrowLeft, CheckCircle, Zap, Target, BookOpen, Code2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';

const CAREER_GOALS = [
  'Full Stack Web Developer', 'Frontend Engineer', 'Backend Engineer',
  'Machine Learning Engineer', 'DevOps Engineer', 'Android Developer',
  'iOS Developer', 'Data Scientist', 'Cybersecurity Engineer', 'Blockchain Developer',
];

const SKILLS_LIST = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'React', 'Node.js',
  'SQL', 'HTML/CSS', 'Git', 'Docker', 'AWS', 'MongoDB', 'PostgreSQL', 'Redis',
  'GraphQL', 'REST APIs', 'Machine Learning', 'Data Structures', 'Algorithms',
];

const TARGET_COMPANIES = [
  'Google', 'Microsoft', 'Amazon', 'Apple', 'Meta', 'Netflix', 'Flipkart',
  'Uber', 'Swiggy', 'Zomato', 'Razorpay', 'CRED', 'Startups (General)', 'MNCs (General)',
];

const STEPS = [
  { title: 'Career Goal', desc: "What's your dream role?", icon: Target },
  { title: 'Current Skills', desc: 'What do you already know?', icon: Code2 },
  { title: 'Target Companies', desc: 'Where do you want to work?', icon: Zap },
  { title: 'Study Plan', desc: 'How much time can you dedicate?', icon: BookOpen },
  { title: "Let's Go!", desc: 'Your journey is about to start', icon: CheckCircle },
];

export function OnboardingModal({ onClose }: { onClose: () => void }) {
  const { profile, fetchProfile } = useAuthStore();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    career_goal: '',
    experience_level: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
    current_skills: [] as string[],
    target_companies: [] as string[],
    study_hours_per_day: 2,
    github_username: '',
    leetcode_username: '',
    graduation_year: new Date().getFullYear() + 1,
  });

  const toggleSkill = (skill: string) => {
    setFormData(f => ({
      ...f,
      current_skills: f.current_skills.includes(skill)
        ? f.current_skills.filter(s => s !== skill)
        : [...f.current_skills, skill],
    }));
  };

  const toggleCompany = (company: string) => {
    setFormData(f => ({
      ...f,
      target_companies: f.target_companies.includes(company)
        ? f.target_companies.filter(c => c !== company)
        : [...f.target_companies, company],
    }));
  };

  const handleFinish = async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      const { error } = await supabase.from('profiles').update({
        ...formData,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      }).eq('id', profile.id);
      if (error) throw error;
      await fetchProfile(profile.id);
      toast.success('Profile set up! Your AI roadmap awaits.');
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setLoading(false);
    }
  };

  const canAdvance = () => {
    if (step === 0) return formData.career_goal.trim().length > 0;
    if (step === 1) return formData.current_skills.length > 0 || true;
    return true;
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg bg-card border border-border rounded-2xl overflow-hidden shadow-2xl">
        {/* Progress bar */}
        <div className="h-1 bg-secondary">
          <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between p-6 pb-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
              <Zap className="h-4 w-4 text-blue-400" />
            </div>
            <span className="font-semibold text-sm text-muted-foreground">{step + 1} / {STEPS.length}</span>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 pt-4">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              <h2 className="text-xl font-bold mb-1">{STEPS[step].title}</h2>
              <p className="text-muted-foreground text-sm mb-5">{STEPS[step].desc}</p>

              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <Label className="mb-2 block">Career Goal</Label>
                    <Select value={formData.career_goal} onValueChange={v => setFormData(f => ({ ...f, career_goal: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select your career goal..." /></SelectTrigger>
                      <SelectContent>
                        {CAREER_GOALS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="mb-2 block">Experience Level</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['beginner', 'intermediate', 'advanced'] as const).map(level => (
                        <button key={level} type="button" onClick={() => setFormData(f => ({ ...f, experience_level: level }))}
                          className={`p-3 rounded-xl border-2 text-sm capitalize transition-all ${formData.experience_level === level ? 'border-blue-500 bg-blue-500/10 text-blue-400 font-medium' : 'border-border hover:border-border/80'}`}>
                          {level === 'beginner' ? '🌱' : level === 'intermediate' ? '⚡' : '🚀'} {level}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="mb-2 block text-xs">GitHub Username</Label>
                      <Input placeholder="octocat" value={formData.github_username} onChange={e => setFormData(f => ({ ...f, github_username: e.target.value }))} />
                    </div>
                    <div>
                      <Label className="mb-2 block text-xs">LeetCode Username</Label>
                      <Input placeholder="username" value={formData.leetcode_username} onChange={e => setFormData(f => ({ ...f, leetcode_username: e.target.value }))} />
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-3">Select all skills you&apos;re comfortable with:</p>
                  <div className="flex flex-wrap gap-2 max-h-64 overflow-y-auto scrollbar-thin">
                    {SKILLS_LIST.map(skill => (
                      <button key={skill} type="button" onClick={() => toggleSkill(skill)}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition-all ${formData.current_skills.includes(skill) ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border hover:border-border/70'}`}>
                        {skill}
                      </button>
                    ))}
                  </div>
                  {formData.current_skills.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-3">{formData.current_skills.length} skills selected</p>
                  )}
                </div>
              )}

              {step === 2 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-3">Pick up to 5 companies you want to target:</p>
                  <div className="flex flex-wrap gap-2">
                    {TARGET_COMPANIES.map(company => (
                      <button key={company} type="button" onClick={() => toggleCompany(company)}
                        disabled={formData.target_companies.length >= 5 && !formData.target_companies.includes(company)}
                        className={`px-3 py-1.5 rounded-lg border text-sm transition-all disabled:opacity-50 ${formData.target_companies.includes(company) ? 'border-green-500 bg-green-500/10 text-green-400' : 'border-border hover:border-border/70'}`}>
                        {company}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <Label className="mb-2 block">Hours per day available for studying</Label>
                    <div className="grid grid-cols-4 gap-2">
                      {[1, 2, 3, 4].map(h => (
                        <button key={h} type="button" onClick={() => setFormData(f => ({ ...f, study_hours_per_day: h }))}
                          className={`p-3 rounded-xl border-2 text-sm transition-all ${formData.study_hours_per_day === h ? 'border-blue-500 bg-blue-500/10 text-blue-400 font-medium' : 'border-border hover:border-border/80'}`}>
                          {h}h
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="mb-2 block">Graduation Year</Label>
                    <Select value={String(formData.graduation_year)} onValueChange={v => setFormData(f => ({ ...f, graduation_year: parseInt(v) }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[2024, 2025, 2026, 2027, 2028].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="text-center py-4">
                  <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-blue-500/30 float-animation">
                    <Zap className="h-10 w-10 text-white" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">You&apos;re all set, {profile?.full_name?.split(' ')[0]}!</h3>
                  <p className="text-muted-foreground text-sm mb-5">Your personalized career intelligence platform is ready. Head to the Roadmap section to generate your AI career path.</p>
                  <div className="grid grid-cols-2 gap-3 text-left">
                    {[
                      { icon: '🗺️', text: `Career: ${formData.career_goal || 'Not set'}` },
                      { icon: '⚡', text: `Level: ${formData.experience_level}` },
                      { icon: '🎯', text: `Companies: ${formData.target_companies.length || 0} selected` },
                      { icon: '⏰', text: `Study: ${formData.study_hours_per_day}h/day` },
                    ].map(({ icon, text }) => (
                      <div key={text} className="flex items-center gap-2 text-sm bg-secondary/50 rounded-lg p-2.5">
                        <span>{icon}</span> <span className="truncate">{text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between px-6 pb-6">
          <Button variant="ghost" onClick={() => setStep(s => s - 1)} disabled={step === 0} className="gap-1">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(s => s + 1)} disabled={!canAdvance()} className="bg-blue-600 hover:bg-blue-700 text-white gap-1">
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleFinish} disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white gap-1">
              {loading ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <>Launch Dashboard <Zap className="h-4 w-4" /></>}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
