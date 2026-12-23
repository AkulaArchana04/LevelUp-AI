'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Zap, ArrowRight, Mail, Lock, User, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

const schema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['student', 'tpo']),
});
type FormData = z.infer<typeof schema>;

const CAREER_TIPS = [
  { icon: '🚀', text: '94% of students report faster career growth after 3 months' },
  { icon: '🏆', text: 'Top users earn 200K+ XP through real engineering activities' },
  { icon: '🤖', text: 'Your AI mentor personalizes your path every single day' },
  { icon: '📊', text: 'Track 12+ metrics that matter to recruiters and TPOs' },
];

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setTipIndex(i => (i + 1) % CAREER_TIPS.length), 3500);
    return () => clearInterval(interval);
  }, []);

  const defaultRole = (searchParams.get('role') as 'student' | 'tpo') || 'student';

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: defaultRole },
  });

  const role = watch('role');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: { full_name: data.full_name, role: data.role },
        },
      });
      if (error) throw error;
      if (authData.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: authData.user.id,
          email: data.email,
          full_name: data.full_name,
          role: data.role,
        });
        if (profileError && !profileError.message.includes('duplicate')) {
          console.error('Profile creation error:', profileError);
        }
      }
      toast.success('Account created! Welcome to LevelUp AI!');
      router.push('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      toast.error(msg.includes('already registered') ? 'Email already in use. Try signing in.' : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600/20 via-blue-600/10 to-cyan-600/10 border-r border-border/50 relative overflow-hidden flex-col justify-center items-center p-12">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 -left-20 w-80 h-80 rounded-full bg-blue-500/15 blur-3xl" />
          <div className="absolute bottom-20 -right-10 w-64 h-64 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#3b82f6 1px, transparent 1px), linear-gradient(to right, #3b82f6 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
        </div>
        <div className="relative z-10 max-w-md text-center">
          <Link href="/" className="flex items-center justify-center gap-2.5 mb-12">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-xl shadow-blue-500/30">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="font-bold text-2xl">LevelUp <span className="text-blue-400">AI</span></span>
          </Link>
          <h2 className="text-3xl font-extrabold mb-4">
            Start Your Career<br />
            <span className="text-blue-400">Intelligence Journey</span>
          </h2>
          <p className="text-muted-foreground mb-10">Free forever for students. Join 50,000+ engineers leveling up.</p>

          <motion.div key={tipIndex} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5 mb-8 text-left">
            <span className="text-2xl">{CAREER_TIPS[tipIndex].icon}</span>
            <p className="text-sm mt-2 text-blue-100">{CAREER_TIPS[tipIndex].text}</p>
          </motion.div>

          <div className="flex justify-center gap-2 mt-4">
            {CAREER_TIPS.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === tipIndex ? 'w-6 bg-blue-400' : 'w-1.5 bg-blue-400/30'}`} />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-3 mt-10 text-center">
            {[
              { value: 'Free', label: 'Forever' },
              { value: '24-Week', label: 'Roadmap' },
              { value: 'AI-First', label: 'Platform' },
            ].map(({ value, label }) => (
              <div key={label} className="rounded-xl border border-border/50 bg-card/60 p-3">
                <p className="font-bold text-blue-400">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-xl">LevelUp <span className="text-blue-400">AI</span></span>
          </div>

          <h1 className="text-3xl font-extrabold mb-1">Create your account</h1>
          <p className="text-muted-foreground mb-8">Start your AI-powered career journey today</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Role Selection */}
            <div className="space-y-1.5">
              <Label>I am a...</Label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'student', label: 'Student', icon: User, desc: 'Learning & placement prep' },
                  { value: 'tpo', label: 'TPO / College', icon: Building2, desc: 'Placement analytics' },
                ].map(({ value, label, icon: Icon, desc }) => (
                  <button key={value} type="button" onClick={() => setValue('role', value as 'student' | 'tpo')}
                    className={`flex flex-col items-start p-4 rounded-xl border-2 transition-all text-left ${role === value ? 'border-blue-500 bg-blue-500/10' : 'border-border hover:border-border/80 bg-card'}`}>
                    <Icon className={`h-5 w-5 mb-1.5 ${role === value ? 'text-blue-400' : 'text-muted-foreground'}`} />
                    <p className={`font-semibold text-sm ${role === value ? 'text-blue-400' : ''}`}>{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="full_name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="full_name" placeholder="Aryan Sharma" className="pl-9" {...register('full_name')} />
              </div>
              {errors.full_name && <p className="text-xs text-destructive">{errors.full_name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" className="pl-9" {...register('email')} />
              </div>
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="password" type={showPass ? 'text' : 'password'} placeholder="Min. 8 characters" className="pl-9 pr-9" {...register('password')} />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <Button type="submit" disabled={loading} className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white btn-glow font-semibold">
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Creating Account...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </div>
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              By signing up, you agree to our{' '}
              <a href="#" className="text-blue-400 hover:underline">Terms of Service</a> and{' '}
              <a href="#" className="text-blue-400 hover:underline">Privacy Policy</a>
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-400 hover:text-blue-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
