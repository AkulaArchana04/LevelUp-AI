'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Target, Play, CheckCircle2, Clock, Brain, MessageSquare,
  Award, Star, BarChart3, Mic, Code2, Layers, User, Plus, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/lib/supabase';
import { generateMockInterview, evaluateInterviewAnswer, generateWithGemini } from '@/lib/gemini';
import { useAuthStore } from '@/store/auth';
import { toast } from 'sonner';
import { formatDate } from '@/lib/utils';

type Question = { question: string; type: string; expected_answer: string; follow_ups: string[] };
type Answer = { question_index: number; answer: string; score?: number; feedback?: string; improvements?: string[] };

const INTERVIEW_TYPES = [
  { value: 'technical', label: 'Technical (DSA)', icon: Code2 },
  { value: 'behavioral', label: 'Behavioral (STAR)', icon: User },
  { value: 'system_design', label: 'System Design', icon: Layers },
  { value: 'hr', label: 'HR Round', icon: MessageSquare },
  { value: 'mixed', label: 'Mixed Round', icon: Brain },
];

const TOP_COMPANIES = ['Google', 'Microsoft', 'Amazon', 'Meta', 'Apple', 'Flipkart', 'Uber', 'Netflix', 'Adobe', 'Atlassian', 'Razorpay', 'CRED', 'General'];

export default function InterviewsPage() {
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeSession, setActiveSession] = useState<{
    interviewId: string;
    questions: Question[];
    currentQ: number;
    answers: Answer[];
    completed: boolean;
    finalScore?: number;
  } | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [config, setConfig] = useState({ type: 'technical', company: 'Google', difficulty: 'medium', numQuestions: 5, role: '' });
  const [starting, setStarting] = useState(false);

  const { data: pastInterviews } = useQuery({
    queryKey: ['mock-interviews', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('mock_interviews').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(10);
      return data ?? [];
    },
    enabled: !!profile?.id,
  });

  const handleStartInterview = async () => {
    if (!profile) return;
    const role = config.role.trim() || profile.career_goal || 'Software Engineer';
    setStarting(true);
    try {
      const questions = await generateMockInterview({ role, company: config.company, interview_type: config.type, difficulty: config.difficulty, num_questions: config.numQuestions });
      const { data, error } = await supabase.from('mock_interviews').insert({
        user_id: profile.id,
        interview_type: config.type,
        role,
        company: config.company,
        difficulty: config.difficulty,
        questions,
        status: 'in_progress',
      }).select().single();
      if (error) throw error;
      setActiveSession({ interviewId: data.id, questions, currentQ: 0, answers: [], completed: false });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to start interview');
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!activeSession || !currentAnswer.trim()) return;
    setEvaluating(true);
    try {
      const q = activeSession.questions[activeSession.currentQ];
      const evaluation = await evaluateInterviewAnswer(q.question, currentAnswer, activeSession.questions[0]?.type ?? 'Software Engineer');
      const newAnswer: Answer = { question_index: activeSession.currentQ, answer: currentAnswer, ...evaluation };
      const newAnswers = [...activeSession.answers, newAnswer];
      const isLast = activeSession.currentQ >= activeSession.questions.length - 1;

      if (isLast) {
        const avgScore = newAnswers.reduce((s, a) => s + (a.score ?? 70), 0) / newAnswers.length;
        await supabase.from('mock_interviews').update({ answers: newAnswers, overall_score: avgScore, status: 'completed', completed_at: new Date().toISOString() }).eq('id', activeSession.interviewId);
        // Award XP
        if (profile?.id) {
          await supabase.from('xp_events').insert({ user_id: profile.id, action: `Completed ${config.type} mock interview`, category: 'interview', xp_awarded: 300 });
          await supabase.from('profiles').update({ total_xp: (profile.total_xp ?? 0) + 300 }).eq('id', profile.id);
        }
        setActiveSession(s => s ? { ...s, answers: newAnswers, completed: true, finalScore: Math.round(avgScore) } : null);
        queryClient.invalidateQueries({ queryKey: ['mock-interviews'] });
        toast.success('Interview completed! +300 XP');
      } else {
        setActiveSession(s => s ? { ...s, currentQ: s.currentQ + 1, answers: newAnswers } : null);
        setCurrentAnswer('');
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Evaluation failed');
    } finally {
      setEvaluating(false);
    }
  };

  const currentQuestion = activeSession?.questions[activeSession.currentQ];
  const lastAnswer = activeSession?.answers[activeSession.answers.length - 1];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Mic className="h-6 w-6 text-green-400" /> Mock Interviews</h1>
          <p className="text-muted-foreground text-sm mt-0.5">AI-powered interview practice with instant feedback</p>
        </div>
      </div>

      {activeSession ? (
        <div className="space-y-4">
          {/* Interview Progress */}
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                  {config.type.replace('_', ' ')} Interview
                </Badge>
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20">{config.company}</Badge>
              </div>
              {!activeSession.completed && (
                <p className="text-sm text-muted-foreground">Question {activeSession.currentQ + 1} of {activeSession.questions.length}</p>
              )}
            </div>
            <div className="h-2 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${activeSession.completed ? 100 : ((activeSession.currentQ) / activeSession.questions.length) * 100}%` }} />
            </div>
          </div>

          {activeSession.completed ? (
            /* Interview Complete */
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-border bg-card p-8 text-center">
              <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-green-500/25">
                <CheckCircle2 className="h-10 w-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Interview Complete!</h2>
              <p className="text-5xl font-black text-green-400 mb-1">{activeSession.finalScore}%</p>
              <p className="text-muted-foreground mb-6">Overall Score</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {activeSession.answers.map((a, i) => (
                  <div key={i} className="rounded-xl border border-border bg-secondary/30 p-3 text-left">
                    <p className="text-xs font-medium mb-1 truncate">Q{i + 1}: {activeSession.questions[i]?.question.slice(0, 50)}...</p>
                    <p className="text-lg font-bold" style={{ color: (a.score ?? 70) >= 70 ? '#22c55e' : '#f59e0b' }}>{a.score ?? 70}%</p>
                    <p className="text-xs text-muted-foreground mt-1">{a.feedback?.slice(0, 80)}...</p>
                  </div>
                ))}
              </div>
              <Button onClick={() => { setActiveSession(null); setCurrentAnswer(''); }} className="bg-blue-600 hover:bg-blue-700 text-white">
                Start New Interview
              </Button>
            </motion.div>
          ) : (
            /* Question UI */
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-3 space-y-4">
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Brain className="h-5 w-5 text-violet-400" />
                    <p className="font-semibold">Question {activeSession.currentQ + 1}</p>
                    <Badge className="text-xs bg-violet-500/10 text-violet-400 border-violet-500/20 capitalize">{currentQuestion?.type}</Badge>
                  </div>
                  <p className="text-base font-medium leading-relaxed">{currentQuestion?.question}</p>
                </div>

                <div className="rounded-2xl border border-border bg-card p-5">
                  <p className="text-sm font-medium mb-3">Your Answer</p>
                  <Textarea
                    value={currentAnswer}
                    onChange={e => setCurrentAnswer(e.target.value)}
                    placeholder="Type your answer here... Be specific and use examples (STAR format for behavioral questions)"
                    className="min-h-[160px] text-sm resize-none"
                  />
                  <div className="flex gap-3 mt-3">
                    <Button onClick={handleSubmitAnswer} disabled={!currentAnswer.trim() || evaluating} className="flex-1 bg-green-600 hover:bg-green-700 text-white">
                      {evaluating ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Evaluating...</> : <>{activeSession.currentQ < activeSession.questions.length - 1 ? 'Submit & Next' : 'Finish Interview'} <ArrowRight className="h-4 w-4 ml-1" /></>}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Feedback panel */}
              <div className="lg:col-span-2 space-y-3">
                {lastAnswer && (
                  <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                    className="rounded-2xl border border-border bg-card p-4">
                    <p className="font-semibold text-sm mb-2 flex items-center gap-2">
                      <Star className="h-4 w-4 text-amber-400" />
                      Previous Answer Feedback
                    </p>
                    <div className="text-center mb-3">
                      <p className="text-3xl font-bold" style={{ color: (lastAnswer.score ?? 70) >= 70 ? '#22c55e' : '#f59e0b' }}>{lastAnswer.score ?? 70}%</p>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{lastAnswer.feedback}</p>
                    {lastAnswer.improvements && lastAnswer.improvements.length > 0 && (
                      <div className="mt-3">
                        <p className="text-xs font-semibold mb-1.5">Improvements:</p>
                        {lastAnswer.improvements.map((imp, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs mt-1">
                            <div className="h-1.5 w-1.5 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                            {imp}
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                <div className="rounded-2xl border border-border bg-card p-4">
                  <p className="font-semibold text-sm mb-3">Tips for this Question</p>
                  <div className="space-y-2">
                    {currentQuestion?.follow_ups?.slice(0, 2).map((fq, i) => (
                      <div key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                        <span className="text-blue-400 flex-shrink-0">→</span>{fq}
                      </div>
                    ))}
                    {currentQuestion?.type === 'behavioral' && (
                      <div className="mt-2 p-2 rounded-lg bg-blue-500/5 border border-blue-500/10 text-xs text-blue-400">
                        💡 Use the STAR format: Situation, Task, Action, Result
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Setup + History */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Config */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-border bg-card p-6 space-y-5">
              <h2 className="font-bold text-lg">Configure Interview</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Target Role</p>
                  <input className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/30 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    placeholder={profile?.career_goal ?? 'Software Engineer'} value={config.role}
                    onChange={e => setConfig(c => ({ ...c, role: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Target Company</p>
                  <Select value={config.company} onValueChange={v => setConfig(c => ({ ...c, company: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TOP_COMPANIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium mb-2">Interview Type</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {INTERVIEW_TYPES.map(({ value, label, icon: Icon }) => (
                    <button key={value} onClick={() => setConfig(c => ({ ...c, type: value }))}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 text-sm transition-all ${config.type === value ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border hover:border-border/80'}`}>
                      <Icon className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-2">Difficulty</p>
                  <div className="flex gap-2">
                    {['easy', 'medium', 'hard'].map(d => (
                      <button key={d} onClick={() => setConfig(c => ({ ...c, difficulty: d }))}
                        className={`flex-1 py-2 rounded-lg border-2 text-xs capitalize transition-all ${config.difficulty === d ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border'}`}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2">Questions: {config.numQuestions}</p>
                  <div className="flex gap-2">
                    {[3, 5, 8, 10].map(n => (
                      <button key={n} onClick={() => setConfig(c => ({ ...c, numQuestions: n }))}
                        className={`flex-1 py-2 rounded-lg border-2 text-xs transition-all ${config.numQuestions === n ? 'border-blue-500 bg-blue-500/10 text-blue-400' : 'border-border'}`}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button onClick={handleStartInterview} disabled={starting} size="lg" className="w-full bg-green-600 hover:bg-green-700 text-white">
                {starting ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Generating Questions...</> : <><Play className="h-5 w-5 mr-2" />Start Mock Interview · +300 XP</>}
              </Button>
            </div>
          </div>

          {/* Past Interviews */}
          <div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-bold mb-4">Recent Sessions</h2>
              {pastInterviews && pastInterviews.length > 0 ? (
                <div className="space-y-2">
                  {pastInterviews.slice(0, 6).map((interview: Record<string, unknown>) => (
                    <div key={interview.id as string} className="p-3 rounded-xl border border-border/50 bg-secondary/30">
                      <div className="flex items-center justify-between mb-1">
                        <Badge className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20 capitalize">{(interview.interview_type as string).replace('_', ' ')}</Badge>
                        {interview.status === 'completed' && (
                          <p className="font-bold text-sm text-green-400">{Math.round(interview.overall_score as number)}%</p>
                        )}
                      </div>
                      <p className="text-xs font-medium">{interview.role as string} @ {interview.company as string}</p>
                      <p className="text-xs text-muted-foreground mt-1">{formatDate(interview.created_at as string)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6">
                  <Mic className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No interviews yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
