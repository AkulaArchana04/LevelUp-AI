'use client';

import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, Bot, User, Sparkles, RefreshCw, BookOpen, Target, TrendingUp, Brain, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { supabase } from '@/lib/supabase';
import { generateWithGemini } from '@/lib/gemini';
import { useAuthStore } from '@/store/auth';
import { formatRelativeTime } from '@/lib/utils';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import type { MentorMessage } from '@/lib/supabase';

const QUICK_PROMPTS = [
  { icon: Target, text: 'What should I focus on today?', color: 'text-blue-400' },
  { icon: TrendingUp, text: 'Analyze my progress and suggest improvements', color: 'text-green-400' },
  { icon: BookOpen, text: 'Explain system design concepts', color: 'text-violet-400' },
  { icon: Brain, text: 'Am I on track for placements?', color: 'text-amber-400' },
];

const SYSTEM_INSTRUCTION = `You are "Aria", an expert AI career mentor for software engineers and computer science students on LevelUp AI platform. You have deep expertise in:
- Career roadmaps and learning paths for software engineering roles
- Interview preparation (DSA, system design, behavioral)
- Resume building and ATS optimization
- GitHub portfolio building
- Competitive programming (LeetCode, CodeChef, Codeforces, HackerRank)
- Campus placement preparation
- Burnout detection and study planning
- Open source contributions
- Cloud technologies, DevOps, AI/ML

Be concise but comprehensive. Use bullet points and structure for clarity. Motivate users, detect signs of burnout from their messages, and always relate advice back to their career goals. Format responses with clear sections when needed.`;

export default function MentorPage() {
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const [sessionId] = useState(() => uuidv4());
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: messages, isLoading } = useQuery({
    queryKey: ['mentor-messages', profile?.id, sessionId],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('mentor_conversations').select('*').eq('user_id', profile.id).eq('session_id', sessionId).order('created_at');
      return (data ?? []) as MentorMessage[];
    },
    enabled: !!profile?.id,
  });

  const { data: allSessions } = useQuery({
    queryKey: ['mentor-sessions', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('mentor_conversations').select('session_id, content, created_at').eq('user_id', profile.id).eq('role', 'user').order('created_at', { ascending: false });
      const seen = new Set<string>();
      return (data ?? []).filter(m => { if (seen.has(m.session_id)) return false; seen.add(m.session_id); return true; }).slice(0, 10);
    },
    enabled: !!profile?.id,
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const sendMutation = useMutation({
    mutationFn: async (userMessage: string) => {
      if (!profile?.id) throw new Error('Not authenticated');

      // Save user message
      await supabase.from('mentor_conversations').insert({ user_id: profile.id, session_id: sessionId, role: 'user', content: userMessage });

      // Build context from recent messages
      const history = (messages ?? []).slice(-8).map(m => ({
        role: m.role as 'user' | 'model',
        parts: [{ text: m.content }],
      }));

      // Enhance with profile context
      const contextualPrompt = `${userMessage}

[My Profile Context - use this to personalize your response:]
- Career Goal: ${profile.career_goal ?? 'Not set'}
- Experience Level: ${profile.experience_level}
- Current Skills: ${(profile.current_skills ?? []).slice(0, 10).join(', ') || 'Not set'}
- Target Companies: ${(profile.target_companies ?? []).join(', ') || 'Not set'}
- XP Level: ${profile.current_level} (${profile.total_xp} XP)
- Streak: ${profile.streak_days} days`;

      const aiResponse = await generateWithGemini(contextualPrompt, SYSTEM_INSTRUCTION, history);

      // Save AI response
      await supabase.from('mentor_conversations').insert({ user_id: profile.id, session_id: sessionId, role: 'assistant', content: aiResponse });

      // Track AI usage
      await supabase.from('ai_usage').insert({ user_id: profile.id, feature: 'mentor', tokens_used: Math.floor((userMessage.length + aiResponse.length) / 4) });

      return aiResponse;
    },
    onMutate: () => setIsTyping(true),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mentor-messages'] });
      queryClient.invalidateQueries({ queryKey: ['mentor-sessions'] });
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'Failed to send message'),
    onSettled: () => setIsTyping(false),
  });

  const handleSend = () => {
    const msg = input.trim();
    if (!msg || sendMutation.isPending) return;
    setInput('');
    sendMutation.mutate(msg);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Sessions Sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r border-border bg-card/50 p-3 space-y-2 overflow-y-auto scrollbar-thin flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-semibold">Chat History</p>
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => window.location.reload()}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-2.5 rounded-lg border border-blue-500/30 bg-blue-500/10 cursor-pointer">
          <p className="text-xs font-medium text-blue-400">Current Session</p>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {messages && messages.length > 0 ? messages.find(m => m.role === 'user')?.content.slice(0, 40) + '...' : 'New conversation'}
          </p>
        </div>
        {allSessions?.slice(1).map((s) => (
          <div key={s.session_id} className="p-2.5 rounded-lg border border-border/50 hover:bg-secondary/50 cursor-pointer transition-colors">
            <p className="text-xs text-muted-foreground truncate">{s.content.slice(0, 50)}...</p>
            <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(s.created_at)}</p>
          </div>
        ))}
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <div className="px-5 py-3 border-b border-border flex items-center gap-3 flex-shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-bold">Aria — Your AI Mentor</p>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
              <p className="text-xs text-muted-foreground">Online · Powered by Gemini AI</p>
            </div>
          </div>
          <div className="ml-auto flex gap-2">
            <Badge className="text-xs bg-violet-500/10 text-violet-400 border-violet-500/20">
              <Brain className="h-3 w-3 mr-1" />Adaptive Memory
            </Badge>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
          {/* Welcome Message */}
          {(!messages || messages.length === 0) && !isLoading && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl mx-auto text-center pt-8">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-violet-500/25 float-animation">
                <Bot className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-xl font-bold mb-2">Hi {profile?.full_name?.split(' ')[0]}, I&apos;m Aria!</h2>
              <p className="text-muted-foreground text-sm mb-6">
                Your AI career mentor with adaptive memory. I know your goals, track your progress, and give personalized guidance every day.
              </p>
              <div className="grid grid-cols-2 gap-3 text-left">
                {QUICK_PROMPTS.map(({ icon: Icon, text, color }) => (
                  <button key={text} onClick={() => { setInput(text); textareaRef.current?.focus(); }}
                    className="flex items-start gap-2.5 p-3 rounded-xl border border-border/50 bg-card hover:bg-secondary/80 transition-all text-left group">
                    <Icon className={`h-4 w-4 flex-shrink-0 mt-0.5 ${color}`} />
                    <p className="text-xs">{text}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Messages */}
          <AnimatePresence initial={false}>
            {messages?.map((msg) => (
              <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className="flex-shrink-0">
                  {msg.role === 'assistant' ? (
                    <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                  ) : (
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-cyan-500 text-white text-xs font-bold">
                        {profile?.full_name?.charAt(0) ?? 'U'}
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
                <div className={`max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                  <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-tr-sm'
                      : 'bg-card border border-border rounded-tl-sm'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                  <p className="text-xs text-muted-foreground px-1">{formatRelativeTime(msg.created_at)}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="h-2 w-2 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: `${i * 200}ms` }} />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-border flex-shrink-0">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask Aria anything about your career, skills, interviews..."
                className="min-h-[52px] max-h-32 resize-none pr-4 text-sm"
                rows={1}
              />
            </div>
            <Button onClick={handleSend} disabled={!input.trim() || sendMutation.isPending}
              className="h-[52px] w-[52px] p-0 bg-blue-600 hover:bg-blue-700 text-white flex-shrink-0">
              <Send className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Aria remembers your conversations and adapts to your learning journey · Press Enter to send
          </p>
        </div>
      </div>
    </div>
  );
}
