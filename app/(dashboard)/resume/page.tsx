'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useDropzone } from 'react-dropzone';
import {
  FileText, Upload, CheckCircle2, AlertCircle, TrendingUp, Target,
  BarChart3, Lightbulb, Star, ChevronDown, ChevronRight, Sparkles,
  Download, Trash2, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/lib/supabase';
import { analyzeResume } from '@/lib/gemini';
import { useAuthStore } from '@/store/auth';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import type { Resume } from '@/lib/supabase';

function ScoreRing({ score, label, color }: { score: number; label: string; color: string }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-20 w-20">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={r} fill="none" stroke="hsl(var(--secondary))" strokeWidth="8" />
          <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8"
            strokeDasharray={`${(score / 100) * circ} ${circ}`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-lg font-bold">{score}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground text-center">{label}</p>
    </div>
  );
}

export default function ResumePage() {
  const { profile } = useAuthStore();
  const queryClient = useQueryClient();
  const [analyzing, setAnalyzing] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('suggestions');

  const { data: resumes, isLoading } = useQuery({
    queryKey: ['resumes', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const { data } = await supabase.from('resumes').select('*').eq('user_id', profile.id).order('created_at', { ascending: false });
      return (data ?? []) as Resume[];
    },
    enabled: !!profile?.id,
  });

  const primaryResume = resumes?.find(r => r.is_primary) ?? resumes?.[0] ?? null;

  const analyzeMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!profile?.id) throw new Error('Not authenticated');
      const analysis = await analyzeResume(text, profile.career_goal ?? 'Software Engineer');
      const { error } = await supabase.from('resumes').insert({
        user_id: profile.id,
        file_name: 'Pasted Resume',
        ats_score: analysis.ats_score as number,
        ats_analysis: analysis,
        extracted_skills: analysis.extracted_skills as string[],
        extracted_experience: analysis.extracted_experience as Array<Record<string, unknown>>,
        extracted_education: analysis.extracted_education as Array<Record<string, unknown>>,
        suggestions: analysis.suggestions as Array<{ type: string; message: string; priority: string }>,
        is_primary: (resumes?.length ?? 0) === 0,
      });
      if (error) throw error;
      // Award XP
      await supabase.from('xp_events').insert({ user_id: profile.id, action: 'Resume ATS Analysis', category: 'resume', xp_awarded: 100 });
      return analysis;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
      toast.success('Resume analyzed! +100 XP');
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : 'Analysis failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('resumes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['resumes'] }); toast.success('Resume deleted'); },
  });

  const onDrop = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setAnalyzing(true);
    try {
      const text = await file.text();
      await analyzeMutation.mutateAsync(text);
    } finally {
      setAnalyzing(false);
    }
  }, [analyzeMutation]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.txt'], 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: analyzing,
  });

  const [pastedText, setPastedText] = useState('');

  const atsAnalysis = primaryResume?.ats_analysis as Record<string, unknown> | null;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2"><FileText className="h-6 w-6 text-blue-400" /> Resume Analyzer</h1>
        <p className="text-muted-foreground text-sm mt-0.5">AI-powered ATS scoring and improvement suggestions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload + History */}
        <div className="space-y-4">
          {/* Upload area */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold mb-4">Upload Resume</h2>
            <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${isDragActive ? 'border-blue-500 bg-blue-500/10' : 'border-border hover:border-blue-500/50 hover:bg-secondary/30'} ${analyzing ? 'opacity-50 cursor-not-allowed' : ''}`}>
              <input {...getInputProps()} />
              <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">{isDragActive ? 'Drop it here!' : 'Drop PDF or TXT here'}</p>
              <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
            </div>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
              <div className="relative flex justify-center"><span className="bg-card px-2 text-xs text-muted-foreground">or paste text</span></div>
            </div>
            <textarea
              value={pastedText}
              onChange={e => setPastedText(e.target.value)}
              placeholder="Paste your resume content here..."
              className="w-full h-28 text-xs p-3 rounded-lg border border-border bg-secondary/30 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-foreground placeholder:text-muted-foreground"
            />
            <Button onClick={() => pastedText.trim() && analyzeMutation.mutate(pastedText)} disabled={!pastedText.trim() || analyzing || analyzeMutation.isPending}
              className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white">
              {analyzing || analyzeMutation.isPending ? (
                <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Analyzing...</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" />Analyze Resume</>
              )}
            </Button>
          </div>

          {/* History */}
          {resumes && resumes.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-bold mb-3">Resume History</h2>
              <div className="space-y-2">
                {resumes.map(r => (
                  <div key={r.id} className={`flex items-center gap-3 p-2.5 rounded-lg border transition-all cursor-pointer ${r.id === primaryResume?.id ? 'border-blue-500/30 bg-blue-500/5' : 'border-border/50 hover:bg-secondary/50'}`}>
                    <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{r.file_name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(r.created_at)} · ATS: {r.ats_score ?? 0}</p>
                    </div>
                    <button onClick={() => deleteMutation.mutate(r.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Analysis Results */}
        <div className="lg:col-span-2 space-y-4">
          {primaryResume && atsAnalysis ? (
            <>
              {/* Score Overview */}
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-bold">ATS Analysis Results</h2>
                  <Badge className={`text-sm font-bold ${(primaryResume.ats_score ?? 0) >= 80 ? 'bg-green-500/10 text-green-400 border-green-500/30' : (primaryResume.ats_score ?? 0) >= 60 ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>
                    ATS Score: {primaryResume.ats_score ?? 0}/100
                  </Badge>
                </div>
                <div className="flex justify-around gap-4 flex-wrap">
                  <ScoreRing score={primaryResume.ats_score ?? 0} label="Overall ATS" color="#3b82f6" />
                  <ScoreRing score={(atsAnalysis.keyword_match as number) ?? 0} label="Keywords" color="#22c55e" />
                  <ScoreRing score={(atsAnalysis.formatting_score as number) ?? 0} label="Formatting" color="#f59e0b" />
                  <ScoreRing score={(atsAnalysis.content_score as number) ?? 0} label="Content" color="#8b5cf6" />
                </div>
              </div>

              {/* Skills Extracted */}
              {Array.isArray(primaryResume.extracted_skills) && primaryResume.extracted_skills.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <h3 className="font-semibold mb-3 text-sm flex items-center gap-2"><Star className="h-4 w-4 text-amber-400" /> Skills Detected</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {primaryResume.extracted_skills.map(s => (
                      <Badge key={s} className="text-xs bg-blue-500/10 text-blue-400 border-blue-500/20">{s}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {Array.isArray(primaryResume.suggestions) && primaryResume.suggestions.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-5">
                  <button className="flex items-center justify-between w-full mb-3" onClick={() => setExpandedSection(expandedSection === 'suggestions' ? null : 'suggestions')}>
                    <h3 className="font-semibold text-sm flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-400" /> AI Suggestions ({primaryResume.suggestions.length})</h3>
                    {expandedSection === 'suggestions' ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                  <AnimatePresence>
                    {expandedSection === 'suggestions' && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden space-y-2">
                        {primaryResume.suggestions.map((s, i) => (
                          <div key={i} className={`flex gap-3 p-3 rounded-lg border ${
                            s.priority === 'high' ? 'border-red-500/20 bg-red-500/5' :
                            s.priority === 'medium' ? 'border-amber-500/20 bg-amber-500/5' :
                            'border-border/50 bg-secondary/30'
                          }`}>
                            <div className={`h-5 w-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5 ${
                              s.priority === 'high' ? 'bg-red-500 text-white' :
                              s.priority === 'medium' ? 'bg-amber-500 text-white' :
                              'bg-secondary text-muted-foreground'
                            }`}>{i + 1}</div>
                            <p className="text-xs leading-relaxed">{s.message}</p>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Missing Keywords */}
              {Array.isArray((atsAnalysis.missing_keywords as string[])) && (atsAnalysis.missing_keywords as string[]).length > 0 && (
                <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
                  <h3 className="font-semibold text-sm flex items-center gap-2 mb-3 text-red-400">
                    <AlertCircle className="h-4 w-4" /> Missing Keywords
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(atsAnalysis.missing_keywords as string[]).map(k => (
                      <Badge key={k} className="text-xs bg-red-500/10 text-red-400 border-red-500/20">{k}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-border bg-card p-12 text-center">
              <div className="h-16 w-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
                <FileText className="h-8 w-8 text-blue-400" />
              </div>
              <h2 className="text-xl font-bold mb-2">No Resume Analyzed Yet</h2>
              <p className="text-muted-foreground text-sm">Upload or paste your resume to get your ATS score, skill extraction, and AI-powered improvement suggestions.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
