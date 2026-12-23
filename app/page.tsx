'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, Brain, Code2, GitBranch, BarChart3, Trophy, Star,
  Zap, Target, Users, BookOpen, Shield, ChevronRight, Play,
  Sparkles, TrendingUp, Award, Cpu, Globe, MessageSquare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/store/auth';

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12 } },
};

const FEATURES = [
  { icon: Brain, title: 'AI Career Roadmaps', description: 'Get a unique, personalized learning path built from your skills, goals, GitHub, and coding profiles.', color: 'from-blue-500 to-cyan-500', glow: 'shadow-blue-500/25' },
  { icon: Trophy, title: 'Gamified XP System', description: 'Earn XP for real engineering work — commits, deployments, tests, docs, open source, and more.', color: 'from-amber-500 to-yellow-500', glow: 'shadow-amber-500/25' },
  { icon: Target, title: 'Placement Readiness', description: 'AI-computed placement score with detailed breakdowns and company-fit recommendations.', color: 'from-green-500 to-emerald-500', glow: 'shadow-green-500/25' },
  { icon: MessageSquare, title: 'AI Mentor with Memory', description: 'Your adaptive AI mentor remembers your journey, detects burnout, and adjusts your path daily.', color: 'from-violet-500 to-purple-500', glow: 'shadow-violet-500/25' },
  { icon: BarChart3, title: 'ATS Resume Analysis', description: 'Upload your resume for instant ATS scoring with keyword gaps, suggestions, and AI improvements.', color: 'from-rose-500 to-pink-500', glow: 'shadow-rose-500/25' },
  { icon: GitBranch, title: 'GitHub & Code Analytics', description: 'Deep analysis of your GitHub repos, LeetCode, CodeChef, and Codeforces profiles.', color: 'from-cyan-500 to-teal-500', glow: 'shadow-cyan-500/25' },
];

const STATS = [
  { value: '50K+', label: 'Students Leveled Up' },
  { value: '1,200+', label: 'Colleges Onboarded' },
  { value: '94%', label: 'Placement Success Rate' },
  { value: '2M+', label: 'XP Points Awarded' },
];

const STEPS = [
  { step: '01', title: 'Complete Your Profile', desc: 'Tell us your skills, goals, target companies, and link your GitHub and coding profiles.' },
  { step: '02', title: 'Get Your AI Roadmap', desc: 'Receive a unique 24-week personalized learning path with milestones, projects, and interview prep.' },
  { step: '03', title: 'Level Up Daily', desc: 'Complete quests, earn XP for real engineering activities, unlock badges, and climb the leaderboard.' },
  { step: '04', title: 'Land Your Dream Job', desc: 'Track placement readiness, practice mock interviews, and get matched with your ideal companies.' },
];

const TESTIMONIALS = [
  { name: 'Aryan Sharma', role: 'SDE at Google', college: 'IIT Delhi', avatar: 'A', quote: 'LevelUp AI gave me a structured path when I had no idea where to start. The AI roadmap was spot-on for my Google prep.', xp: '142K XP', level: 'Principal' },
  { name: 'Priya Nair', role: 'Frontend Engineer at Atlassian', college: 'NIT Trichy', avatar: 'P', quote: 'The gamification kept me consistent for 6 months straight. Mock interviews and resume analysis were game-changers.', xp: '89K XP', level: 'Architect' },
  { name: 'Rohan Mehta', role: 'ML Engineer at Microsoft', college: 'BITS Pilani', avatar: 'R', quote: 'The AI mentor detected my burnout before I did. The adaptive path adjustments helped me stay on track throughout.', xp: '198K XP', level: 'Distinguished' },
];

const BADGES_PREVIEW = [
  { name: 'First Steps', icon: '🌟', color: '#22c55e', rarity: 'common' },
  { name: 'Code Starter', icon: '💡', color: '#3b82f6', rarity: 'common' },
  { name: 'Streak Warrior', icon: '🔥', color: '#ef4444', rarity: 'uncommon' },
  { name: 'Resume Pro', icon: '📄', color: '#06b6d4', rarity: 'rare' },
  { name: '100 Commits', icon: '⚡', color: '#f97316', rarity: 'epic' },
  { name: 'Placement Ready', icon: '🎯', color: '#fbbf24', rarity: 'epic' },
  { name: 'Open Source Hero', icon: '🌐', color: '#22c55e', rarity: 'epic' },
  { name: 'LeetCode Champion', icon: '🏆', color: '#f59e0b', rarity: 'legendary' },
];

export default function LandingPage() {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const [scrollY, setScrollY] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (user && profile?.onboarding_completed) {
      router.push('/dashboard');
    }
  }, [user, profile, router]);

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${scrollY > 60 ? 'bg-background/95 backdrop-blur-xl border-b border-border shadow-sm' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">
                Level<span className="text-blue-500">Up</span> <span className="text-blue-400">AI</span>
              </span>
            </div>

            <div className="hidden md:flex items-center gap-8">
              {['Features', 'How It Works', 'Testimonials'].map((item) => (
                <a key={item} href={`#${item.toLowerCase().replace(/\s/g, '-')}`}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  {item}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <Button onClick={() => router.push('/dashboard')} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Go to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button variant="ghost" asChild className="text-sm">
                    <Link href="/login">Sign In</Link>
                  </Button>
                  <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white btn-glow">
                    <Link href="/register">Get Started Free</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
        {/* Animated background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-3xl animate-pulse" />
          <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full bg-blue-600/5 blur-3xl" />
          {/* Grid overlay */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(to right, #3b82f6 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div variants={stagger} initial="hidden" animate="visible" className="flex flex-col items-center gap-6">
            <motion.div variants={fadeInUp}>
              <Badge className="px-4 py-1.5 text-sm font-medium bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/15">
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                Powered by Gemini AI
              </Badge>
            </motion.div>

            <motion.h1 variants={fadeInUp} className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1]">
              Your AI-Powered
              <br />
              <span className="gradient-text">Career Intelligence</span>
              <br />
              Platform
            </motion.h1>

            <motion.p variants={fadeInUp} className="text-lg sm:text-xl text-muted-foreground max-w-2xl leading-relaxed">
              Stop guessing what to learn next. LevelUp AI gives you a personalized roadmap, an adaptive AI mentor, gamified progress tracking, and real-world placement intelligence — all in one platform.
            </motion.p>

            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 mt-2">
              <Button size="lg" asChild className="bg-blue-600 hover:bg-blue-700 text-white btn-glow h-12 px-8 text-base font-semibold">
                <Link href="/register">
                  Start Your Journey Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 px-8 text-base border-border/60 hover:bg-secondary/80">
                <Link href="#how-it-works">
                  <Play className="mr-2 h-4 w-4" />
                  See How It Works
                </Link>
              </Button>
            </motion.div>

            <motion.div variants={fadeInUp} className="flex items-center gap-6 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="flex -space-x-2">
                  {['A', 'B', 'C', 'D'].map((l, i) => (
                    <div key={i} className="h-7 w-7 rounded-full border-2 border-background bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold">{l}</div>
                  ))}
                </div>
                <span>50,000+ students leveling up</span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span>4.9/5 from 2,000+ reviews</span>
              </div>
            </motion.div>
          </motion.div>

          {/* Hero Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
            className="mt-16 relative"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background z-10 pointer-events-none" style={{ top: '60%' }} />
            <div className="rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm shadow-2xl shadow-blue-500/10 overflow-hidden mx-auto max-w-5xl">
              <div className="bg-muted/50 px-4 py-3 flex items-center gap-2 border-b border-border">
                {['bg-red-400', 'bg-amber-400', 'bg-green-400'].map((c, i) => (
                  <div key={i} className={`h-3 w-3 rounded-full ${c}`} />
                ))}
                <div className="flex-1 mx-4">
                  <div className="bg-background/80 rounded-md px-3 py-1 text-xs text-muted-foreground text-center max-w-xs mx-auto">
                    levelupai.app/dashboard
                  </div>
                </div>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4">
                <div className="col-span-2 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold">A</div>
                    <div>
                      <p className="font-semibold text-sm">Aryan Sharma</p>
                      <p className="text-xs text-muted-foreground">Level 7 — Architect · 23,450 XP</p>
                    </div>
                    <div className="ml-auto">
                      <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs">🔥 42 day streak</Badge>
                    </div>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full w-[64%] bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Placement Score', value: '78%', color: 'text-green-400' },
                      { label: 'GitHub Score', value: '82/100', color: 'text-blue-400' },
                      { label: 'Problems Solved', value: '347', color: 'text-violet-400' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="bg-muted/40 rounded-lg p-3">
                        <p className={`text-lg font-bold ${color}`}>{value}</p>
                        <p className="text-xs text-muted-foreground">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3">
                    <p className="text-xs font-medium mb-2">Current Roadmap: Full Stack Engineering</p>
                    <div className="space-y-1.5">
                      {['React Advanced Patterns ✓', 'Node.js & APIs ✓', 'System Design (In Progress)', 'Cloud Deployment'].map((m, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs">
                          <div className={`h-1.5 w-1.5 rounded-full ${i < 2 ? 'bg-green-400' : i === 2 ? 'bg-amber-400' : 'bg-muted-foreground/40'}`} />
                          <span className={i < 2 ? 'line-through text-muted-foreground' : ''}>{m}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="bg-muted/30 rounded-lg p-3">
                    <p className="text-xs font-medium mb-2 flex items-center gap-1"><Trophy className="h-3 w-3 text-amber-400" /> Badges Earned</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['🌟', '💡', '🔥', '📄', '⚡', '🎯'].map((badge, i) => (
                        <div key={i} className="h-9 w-9 rounded-lg bg-background flex items-center justify-center text-base">{badge}</div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3">
                    <p className="text-xs font-medium mb-2">Daily Quests</p>
                    <div className="space-y-1.5">
                      {[
                        { name: 'Solve 1 LeetCode', done: true },
                        { name: 'GitHub commit', done: true },
                        { name: 'AI mentor chat', done: false },
                      ].map(({ name, done }) => (
                        <div key={name} className="flex items-center gap-2 text-xs">
                          <div className={`h-3.5 w-3.5 rounded-sm border flex items-center justify-center ${done ? 'bg-green-500 border-green-500' : 'border-border'}`}>
                            {done && <span className="text-white text-[8px]">✓</span>}
                          </div>
                          <span className={done ? 'line-through text-muted-foreground' : ''}>{name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 border-y border-border/50 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map(({ value, label }) => (
              <motion.div key={label} variants={fadeInUp} className="text-center">
                <p className="text-4xl font-extrabold gradient-text mb-1">{value}</p>
                <p className="text-sm text-muted-foreground">{label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <motion.div variants={fadeInUp}>
              <Badge className="px-3 py-1 bg-blue-500/10 text-blue-400 border-blue-500/30 mb-4">
                <Sparkles className="h-3 w-3 mr-1.5" /> Platform Features
              </Badge>
            </motion.div>
            <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-extrabold mb-4">
              Everything You Need to{' '}
              <span className="gradient-text">Level Up</span>
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-lg text-muted-foreground max-w-2xl mx-auto">
              From AI roadmaps to gamified XP, from resume analysis to mock interviews — we've built every tool you need to go from student to industry-ready engineer.
            </motion.p>
          </motion.div>

          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description, color, glow }) => (
              <motion.div key={title} variants={fadeInUp}
                className={`group rounded-2xl border border-border/50 bg-card p-6 card-hover cursor-pointer`}>
                <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 shadow-lg ${glow} group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-bold text-lg mb-2">{title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
                <div className="mt-4 flex items-center text-sm text-blue-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Learn more <ChevronRight className="h-4 w-4 ml-1" />
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Badges Preview */}
      <section className="py-16 bg-muted/20 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
            <h2 className="text-3xl font-bold mb-2">Earn Real <span className="gradient-text-gold">Achievements</span></h2>
            <p className="text-muted-foreground">Badges that showcase your real engineering skills to recruiters</p>
          </motion.div>
          <div className="flex flex-wrap justify-center gap-4">
            {BADGES_PREVIEW.map(({ name, icon, color, rarity }, i) => (
              <motion.div key={name}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="flex flex-col items-center gap-2 group"
              >
                <div className="h-16 w-16 rounded-2xl border border-border/50 bg-card flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300 shadow-lg"
                  style={{ boxShadow: `0 0 20px ${color}33` }}>
                  {icon}
                </div>
                <div className="text-center">
                  <p className="text-xs font-medium">{name}</p>
                  <p className="text-xs capitalize" style={{ color }}>{rarity}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-extrabold mb-4">
              How <span className="gradient-text">LevelUp AI</span> Works
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-lg text-muted-foreground max-w-xl mx-auto">
              Four simple steps from where you are to where you want to be.
            </motion.p>
          </motion.div>

          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map(({ step, title, desc }, i) => (
              <motion.div key={step} variants={fadeInUp} className="relative">
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-[calc(100%+0px)] w-full h-px bg-gradient-to-r from-blue-500/50 to-transparent z-10" />
                )}
                <div className="rounded-2xl border border-border/50 bg-card p-6 h-full">
                  <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center mb-4">
                    <span className="text-2xl font-black gradient-text">{step}</span>
                  </div>
                  <h3 className="font-bold text-lg mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 bg-muted/20 border-y border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }} className="text-center mb-16">
            <motion.h2 variants={fadeInUp} className="text-4xl sm:text-5xl font-extrabold mb-4">
              Students Who <span className="gradient-text">Made It</span>
            </motion.h2>
          </motion.div>
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map(({ name, role, college, avatar, quote, xp, level }) => (
              <motion.div key={name} variants={fadeInUp}
                className="rounded-2xl border border-border/50 bg-card p-6 flex flex-col gap-4 card-hover">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {avatar}
                  </div>
                  <div>
                    <p className="font-bold">{name}</p>
                    <p className="text-sm text-blue-400">{role}</p>
                    <p className="text-xs text-muted-foreground">{college}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">"{quote}"</p>
                <div className="flex gap-2 pt-2 border-t border-border/50">
                  <Badge className="text-xs bg-amber-500/10 text-amber-400 border-amber-500/30">{xp}</Badge>
                  <Badge className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/30">{level}</Badge>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* For TPOs */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-border/50 bg-gradient-to-br from-blue-500/5 to-cyan-500/5 p-10 md:p-16">
            <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <motion.div variants={fadeInUp}>
                <Badge className="mb-4 bg-green-500/10 text-green-400 border-green-500/30">
                  <Users className="h-3 w-3 mr-1.5" /> For TPOs & Colleges
                </Badge>
                <h2 className="text-4xl font-extrabold mb-4">
                  Complete Placement <span className="gradient-text">Intelligence</span>
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  Give your Training & Placement team real-time insights into every student's placement readiness, GitHub activity, coding progress, and skill gaps — department-wise.
                </p>
                <div className="space-y-3">
                  {[
                    'Department-wise placement readiness dashboard',
                    'Real-time GitHub & coding activity tracking',
                    'AI-powered placement probability scores',
                    'Downloadable CSV & PDF reports',
                    'Inactive student alerts & burnout detection',
                    'Resume completion & ATS score analytics',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5 text-sm">
                      <div className="h-5 w-5 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-green-400 text-xs">✓</span>
                      </div>
                      {item}
                    </div>
                  ))}
                </div>
                <Button className="mt-8 bg-green-600 hover:bg-green-700 text-white" asChild>
                  <Link href="/register?role=tpo">
                    Get TPO Access <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </motion.div>
              <motion.div variants={fadeInUp} className="rounded-2xl border border-border/50 bg-card/80 p-6 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold">TPO Dashboard — CS Dept.</p>
                  <Badge className="bg-green-500/10 text-green-400 border-green-500/30 text-xs">Live</Badge>
                </div>
                {[
                  { label: 'Placement Ready (80%+)', value: '142', total: '240', pct: 59, color: 'bg-green-500' },
                  { label: 'In Progress (40-80%)', value: '74', total: '240', pct: 31, color: 'bg-amber-500' },
                  { label: 'Needs Attention (<40%)', value: '24', total: '240', pct: 10, color: 'bg-red-500' },
                ].map(({ label, value, total, pct, color }) => (
                  <div key={label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-medium">{value}/{total}</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full">
                      <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                ))}
                <div className="grid grid-cols-3 gap-3 pt-2">
                  {[
                    { label: 'Avg. Readiness', value: '67%', icon: <TrendingUp className="h-4 w-4 text-blue-400" /> },
                    { label: 'Active Today', value: '186', icon: <Users className="h-4 w-4 text-green-400" /> },
                    { label: 'Avg. XP', value: '34K', icon: <Award className="h-4 w-4 text-amber-400" /> },
                  ].map(({ label, value, icon }) => (
                    <div key={label} className="bg-muted/40 rounded-lg p-3 text-center">
                      <div className="flex justify-center mb-1">{icon}</div>
                      <p className="font-bold text-sm">{value}</p>
                      <p className="text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-transparent to-cyan-600/10" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true }}>
            <motion.div variants={fadeInUp} className="h-20 w-20 rounded-3xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-blue-500/30 float-animation">
              <Zap className="h-10 w-10 text-white" />
            </motion.div>
            <motion.h2 variants={fadeInUp} className="text-5xl font-extrabold mb-4">
              Ready to <span className="gradient-text">Level Up</span>?
            </motion.h2>
            <motion.p variants={fadeInUp} className="text-xl text-muted-foreground mb-8 max-w-xl mx-auto">
              Join 50,000+ students who stopped guessing and started leveling up with AI-powered career intelligence.
            </motion.p>
            <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild className="bg-blue-600 hover:bg-blue-700 text-white btn-glow h-14 px-10 text-lg font-semibold">
                <Link href="/register">
                  Start Free — No Credit Card
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-14 px-10 text-lg border-border/60">
                <Link href="/login">Sign In</Link>
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold">LevelUp AI</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2025 LevelUp AI. Built for the next generation of engineers.
            </p>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
