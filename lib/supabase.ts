import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: 'student' | 'tpo' | 'admin';
  bio: string | null;
  phone: string | null;
  college_id: string | null;
  department_id: string | null;
  graduation_year: number | null;
  current_skills: string[];
  career_goal: string | null;
  target_companies: string[];
  study_hours_per_day: number;
  experience_level: 'beginner' | 'intermediate' | 'advanced';
  github_username: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  leetcode_username: string | null;
  codechef_username: string | null;
  hackerrank_username: string | null;
  codeforces_username: string | null;
  total_xp: number;
  current_level: number;
  streak_days: number;
  last_active_at: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type Roadmap = {
  id: string;
  user_id: string;
  title: string;
  career_goal: string;
  description: string | null;
  career_track_id: string | null;
  target_companies: string[];
  total_weeks: number;
  xp_reward: number;
  completion_percentage: number;
  status: 'active' | 'paused' | 'completed' | 'archived';
  ai_generated: boolean;
  raw_ai_response: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
};

export type RoadmapMilestone = {
  id: string;
  roadmap_id: string;
  user_id: string;
  title: string;
  description: string | null;
  week_number: number;
  milestone_type: 'learning' | 'project' | 'interview_prep' | 'assessment' | 'deployment';
  resources: Array<{ title: string; url: string; type: string }>;
  projects: Array<{ title: string; description: string; tech_stack: string[] }>;
  skills_covered: string[];
  xp_reward: number;
  is_completed: boolean;
  completed_at: string | null;
  order_index: number;
  created_at: string;
};

export type Badge = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  category: string | null;
  criteria: Record<string, unknown>;
  xp_bonus: number;
  is_active: boolean;
  created_at: string;
};

export type UserBadge = {
  id: string;
  user_id: string;
  badge_id: string;
  earned_at: string;
  badges?: Badge;
};

export type Quest = {
  id: string;
  title: string;
  description: string | null;
  quest_type: 'daily' | 'weekly' | 'monthly' | 'seasonal' | 'team';
  category: string | null;
  xp_reward: number;
  badge_reward: string | null;
  requirements: Record<string, unknown>;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
};

export type UserQuest = {
  id: string;
  user_id: string;
  quest_id: string;
  status: 'active' | 'completed' | 'failed' | 'expired';
  progress: Record<string, unknown>;
  progress_percentage: number;
  assigned_at: string;
  completed_at: string | null;
  quests?: Quest;
};

export type XpEvent = {
  id: string;
  user_id: string;
  action: string;
  category: string;
  xp_awarded: number;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type MentorMessage = {
  id: string;
  user_id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type PlacementReadiness = {
  id: string;
  user_id: string;
  overall_score: number;
  technical_score: number;
  project_score: number;
  resume_score: number;
  communication_score: number;
  github_score: number;
  coding_score: number;
  readiness_label: string;
  top_strengths: string[];
  improvement_areas: string[];
  company_fit: Array<{ company: string; fit_score: number; missing_skills: string[] }>;
  analyzed_at: string;
  created_at: string;
};

export type Level = {
  id: number;
  level_number: number;
  title: string;
  min_xp: number;
  max_xp: number;
  color: string | null;
  icon: string | null;
};

export type Notification = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'achievement' | 'quest' | 'mentor';
  link: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type CareerTrack = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  skills_required: string[];
  avg_duration_weeks: number | null;
  difficulty: string;
  is_active: boolean;
  created_at: string;
};

export type GithubProfile = {
  id: string;
  user_id: string;
  github_username: string;
  avatar_url: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  total_stars: number;
  total_commits: number;
  languages: Record<string, number>;
  top_repos: Array<{ name: string; description: string; stars: number; language: string; url: string }>;
  contribution_data: Array<{ date: string; count: number }>;
  quality_score: number;
  last_synced_at: string;
};

export type Resume = {
  id: string;
  user_id: string;
  file_name: string;
  file_url: string | null;
  ats_score: number | null;
  ats_analysis: Record<string, unknown>;
  extracted_skills: string[];
  extracted_experience: Array<Record<string, unknown>>;
  extracted_education: Array<Record<string, unknown>>;
  suggestions: Array<{ type: string; message: string; priority: string }>;
  is_primary: boolean;
  created_at: string;
};
