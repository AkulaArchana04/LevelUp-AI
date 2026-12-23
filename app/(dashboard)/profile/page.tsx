'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import {
  User, Edit3, Save, GitBranch, Code2, Linkedin, Globe, Mail,
  Phone, BookOpen, Target, Building2, Calendar, Zap, Award, Camera,
  X, Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/auth';
import { formatXP, getLevelProgress } from '@/lib/utils';
import { toast } from 'sonner';

const schema = z.object({
  full_name: z.string().min(2).optional(),
  bio: z.string().max(300).optional(),
  phone: z.string().optional(),
  career_goal: z.string().optional(),
  experience_level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  study_hours_per_day: z.number().min(1).max(12).optional(),
  github_username: z.string().optional(),
  linkedin_url: z.string().url().optional().or(z.literal('')),
  portfolio_url: z.string().url().optional().or(z.literal('')),
  leetcode_username: z.string().optional(),
  codechef_username: z.string().optional(),
  hackerrank_username: z.string().optional(),
  codeforces_username: z.string().optional(),
  graduation_year: z.number().optional(),
});
type FormData = z.infer<typeof schema>;

const SKILL_SUGGESTIONS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'React', 'Next.js',
  'Node.js', 'SQL', 'MongoDB', 'PostgreSQL', 'Docker', 'AWS', 'Git',
  'Machine Learning', 'Data Structures', 'Algorithms', 'System Design',
  'REST APIs', 'GraphQL', 'Redis', 'Kubernetes', 'CI/CD',
];

export default function ProfilePage() {
  const { profile, fetchProfile } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [skills, setSkills] = useState<string[]>(profile?.current_skills ?? []);
  const [companies, setCompanies] = useState<string[]>(profile?.target_companies ?? []);
  const [skillInput, setSkillInput] = useState('');
  const [companyInput, setCompanyInput] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: profile?.full_name ?? '',
      bio: profile?.bio ?? '',
      phone: profile?.phone ?? '',
      career_goal: profile?.career_goal ?? '',
      experience_level: profile?.experience_level ?? 'beginner',
      study_hours_per_day: profile?.study_hours_per_day ?? 2,
      github_username: profile?.github_username ?? '',
      linkedin_url: profile?.linkedin_url ?? '',
      portfolio_url: profile?.portfolio_url ?? '',
      leetcode_username: profile?.leetcode_username ?? '',
      codechef_username: profile?.codechef_username ?? '',
      hackerrank_username: profile?.hackerrank_username ?? '',
      codeforces_username: profile?.codeforces_username ?? '',
      graduation_year: profile?.graduation_year ?? new Date().getFullYear() + 1,
    },
  });

  const addSkill = (skill: string) => {
    const s = skill.trim();
    if (s && !skills.includes(s)) setSkills(prev => [...prev, s]);
    setSkillInput('');
  };

  const removeSkill = (skill: string) => setSkills(s => s.filter(x => x !== skill));
  const addCompany = (c: string) => { if (c.trim() && !companies.includes(c.trim())) setCompanies(prev => [...prev, c.trim()]); setCompanyInput(''); };
  const removeCompany = (c: string) => setCompanies(cs => cs.filter(x => x !== c));

  const onSubmit = async (data: FormData) => {
    if (!profile?.id) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('profiles').update({
        ...data,
        current_skills: skills,
        target_companies: companies,
        updated_at: new Date().toISOString(),
      }).eq('id', profile.id);
      if (error) throw error;
      await fetchProfile(profile.id);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return null;

  const levelProgress = getLevelProgress(profile.total_xp, profile.current_level);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Profile Header */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-start gap-5 flex-wrap">
          <div className="relative">
            <Avatar className="h-20 w-20">
              <AvatarImage src={profile.avatar_url ?? ''} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-2xl font-bold">
                {profile.full_name?.charAt(0) ?? 'U'}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap mb-1">
              <h1 className="text-2xl font-bold">{profile.full_name}</h1>
              <Badge className={`capitalize text-xs ${profile.role === 'admin' ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : profile.role === 'tpo' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                {profile.role}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">{profile.email}</p>
            {profile.bio && <p className="text-sm mt-2">{profile.bio}</p>}
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-black text-sm shadow-md">
                  {profile.current_level}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Level {profile.current_level}</p>
                  <p className="text-sm font-bold">{formatXP(profile.total_xp)} XP</p>
                </div>
              </div>
              <div className="flex-1 min-w-[120px]">
                <p className="text-xs text-muted-foreground mb-1">Progress to Level {profile.current_level + 1}</p>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full" style={{ width: `${levelProgress}%` }} />
                </div>
              </div>
              {profile.streak_days > 0 && (
                <Badge className="bg-orange-500/10 text-orange-400 border-orange-500/20">
                  🔥 {profile.streak_days} day streak
                </Badge>
              )}
            </div>
          </div>
          <Button onClick={() => setEditing(!editing)} variant={editing ? 'outline' : 'default'} className={editing ? '' : 'bg-blue-600 hover:bg-blue-700 text-white'}>
            {editing ? <><X className="h-4 w-4 mr-2" />Cancel</> : <><Edit3 className="h-4 w-4 mr-2" />Edit Profile</>}
          </Button>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Personal Info */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-bold flex items-center gap-2"><User className="h-5 w-5 text-blue-400" /> Personal Info</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input {...register('full_name')} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register('phone')} placeholder="+91 XXXXXXXXXX" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Bio</Label>
                <Textarea {...register('bio')} rows={2} placeholder="A brief bio about yourself..." />
              </div>
            </div>
          </div>

          {/* Career Info */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-bold flex items-center gap-2"><Target className="h-5 w-5 text-green-400" /> Career Goals</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Career Goal</Label>
                <Input {...register('career_goal')} placeholder="e.g. Full Stack Developer" />
              </div>
              <div className="space-y-1.5">
                <Label>Experience Level</Label>
                <Select defaultValue={profile.experience_level} onValueChange={v => {}}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Study Hours / Day</Label>
                <Input type="number" min={1} max={12} {...register('study_hours_per_day', { valueAsNumber: true })} />
              </div>
              <div className="space-y-1.5">
                <Label>Graduation Year</Label>
                <Input type="number" min={2020} max={2030} {...register('graduation_year', { valueAsNumber: true })} />
              </div>
            </div>

            {/* Skills */}
            <div>
              <Label className="mb-2 block">Current Skills</Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {skills.map(s => (
                  <Badge key={s} className="bg-blue-500/10 text-blue-400 border-blue-500/20 gap-1.5 cursor-pointer hover:bg-blue-500/20" onClick={() => removeSkill(s)}>
                    {s} <X className="h-3 w-3" />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={skillInput} onChange={e => setSkillInput(e.target.value)} placeholder="Add a skill..." onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSkill(skillInput))} />
                <Button type="button" onClick={() => addSkill(skillInput)} variant="outline" size="sm">Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SKILL_SUGGESTIONS.filter(s => !skills.includes(s)).slice(0, 8).map(s => (
                  <button key={s} type="button" onClick={() => addSkill(s)} className="text-xs px-2 py-1 rounded-md border border-border/50 hover:bg-secondary/80 text-muted-foreground transition-colors">
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Companies */}
            <div>
              <Label className="mb-2 block">Target Companies</Label>
              <div className="flex flex-wrap gap-2 mb-2">
                {companies.map(c => (
                  <Badge key={c} className="bg-green-500/10 text-green-400 border-green-500/20 gap-1.5 cursor-pointer hover:bg-green-500/20" onClick={() => removeCompany(c)}>
                    {c} <X className="h-3 w-3" />
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={companyInput} onChange={e => setCompanyInput(e.target.value)} placeholder="Add company..." onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCompany(companyInput))} />
                <Button type="button" onClick={() => addCompany(companyInput)} variant="outline" size="sm">Add</Button>
              </div>
            </div>
          </div>

          {/* Integrations */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-bold flex items-center gap-2"><GitBranch className="h-5 w-5 text-cyan-400" /> Integrations & Social</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { field: 'github_username', label: 'GitHub Username', placeholder: 'octocat', icon: GitBranch },
                { field: 'leetcode_username', label: 'LeetCode Username', placeholder: 'username', icon: Code2 },
                { field: 'codechef_username', label: 'CodeChef Username', placeholder: 'username', icon: Code2 },
                { field: 'hackerrank_username', label: 'HackerRank Username', placeholder: 'username', icon: Code2 },
                { field: 'codeforces_username', label: 'Codeforces Handle', placeholder: 'handle', icon: Code2 },
                { field: 'linkedin_url', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...', icon: Linkedin },
                { field: 'portfolio_url', label: 'Portfolio URL', placeholder: 'https://yoursite.com', icon: Globe },
              ].map(({ field, label, placeholder, icon: Icon }) => (
                <div key={field} className="space-y-1.5">
                  <Label>{label}</Label>
                  <div className="relative">
                    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input className="pl-9" placeholder={placeholder} {...register(field as keyof FormData)} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white w-full h-11">
            {saving ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Saving...</> : <><Save className="h-4 w-4 mr-2" />Save Changes</>}
          </Button>
        </form>
      ) : (
        /* View Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Career Goals */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold mb-4 flex items-center gap-2"><Target className="h-5 w-5 text-green-400" /> Career Profile</h2>
            <div className="space-y-3">
              {[
                { label: 'Career Goal', value: profile.career_goal, icon: Target },
                { label: 'Experience', value: profile.experience_level, icon: BookOpen },
                { label: 'Study Hours', value: `${profile.study_hours_per_day}h / day`, icon: Calendar },
                { label: 'Grad Year', value: profile.graduation_year?.toString(), icon: Building2 },
              ].map(({ label, value, icon: Icon }) => value ? (
                <div key={label} className="flex items-center gap-3 text-sm">
                  <Icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <span className="text-muted-foreground w-28 flex-shrink-0">{label}</span>
                  <span className="font-medium capitalize">{value}</span>
                </div>
              ) : null)}
            </div>
            {profile.current_skills.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.current_skills.map(s => <Badge key={s} className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20">{s}</Badge>)}
                </div>
              </div>
            )}
            {profile.target_companies.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Target Companies</p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.target_companies.map(c => <Badge key={c} className="text-xs bg-green-500/10 text-green-400 border-green-500/20">{c}</Badge>)}
                </div>
              </div>
            )}
          </div>

          {/* Integrations */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold mb-4 flex items-center gap-2"><GitBranch className="h-5 w-5 text-cyan-400" /> Integrations</h2>
            <div className="space-y-3">
              {[
                { label: 'GitHub', value: profile.github_username, icon: GitBranch, color: 'text-gray-400', prefix: '@' },
                { label: 'LeetCode', value: profile.leetcode_username, icon: Code2, color: 'text-orange-400', prefix: '@' },
                { label: 'CodeChef', value: profile.codechef_username, icon: Code2, color: 'text-amber-400', prefix: '@' },
                { label: 'HackerRank', value: profile.hackerrank_username, icon: Code2, color: 'text-green-400', prefix: '@' },
                { label: 'Codeforces', value: profile.codeforces_username, icon: Code2, color: 'text-blue-400', prefix: '@' },
                { label: 'LinkedIn', value: profile.linkedin_url, icon: Linkedin, color: 'text-blue-400', prefix: '' },
                { label: 'Portfolio', value: profile.portfolio_url, icon: Globe, color: 'text-violet-400', prefix: '' },
              ].map(({ label, value, icon: Icon, color, prefix }) => (
                <div key={label} className={`flex items-center gap-3 text-sm ${!value ? 'opacity-40' : ''}`}>
                  <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
                  <span className="text-muted-foreground w-24 flex-shrink-0 text-xs">{label}</span>
                  {value ? (
                    <span className="font-medium text-xs truncate">{prefix}{value}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Not connected</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
