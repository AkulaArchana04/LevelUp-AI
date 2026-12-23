/*
# LevelUp AI - Core Platform Schema

## Overview
Full schema for LevelUp AI - an AI-powered Gamified Career & Employability Intelligence Platform.

## New Tables

### User Management
- `profiles` - Extended user profiles (name, role, bio, skills, career goals, social links)
- `user_settings` - Per-user settings (theme, notifications, privacy)

### Career & Roadmaps
- `career_tracks` - Predefined career tracks (Frontend, Backend, ML, etc.)
- `roadmaps` - AI-generated personalized learning roadmaps per user
- `roadmap_milestones` - Individual milestones within a roadmap
- `milestone_progress` - User progress on each milestone

### Gamification
- `xp_events` - XP award ledger (what action earned how much XP)
- `badges` - Badge definitions (name, icon, description, criteria)
- `user_badges` - Badges earned by users
- `levels` - Level thresholds and titles
- `quests` - Quest definitions (daily/weekly/monthly/seasonal)
- `user_quests` - Quest assignments and completion status per user
- `leaderboards` - Cached leaderboard snapshots

### Skills & Analysis
- `skills` - Global skills catalog
- `user_skills` - Skills claimed by users with proficiency level
- `skill_gaps` - AI-identified skill gaps per user
- `resumes` - Uploaded resume metadata and ATS analysis results

### Placement & Jobs
- `placement_readiness` - Computed readiness scores per user
- `company_recommendations` - AI-recommended companies per user
- `mock_interviews` - Mock interview sessions and results

### Mentor & AI
- `mentor_conversations` - AI mentor chat history (with memory)
- `ai_usage` - Track AI API usage per user for quotas

### Integrations
- `github_profiles` - Linked GitHub profile data
- `coding_profiles` - LeetCode/CodeChef/HackerRank/Codeforces stats

### Notifications
- `notifications` - In-app notifications

### Team & Social
- `teams` - Team definitions for team challenges
- `team_members` - Team membership

### TPO / Admin
- `colleges` - College/institution records
- `departments` - Departments within colleges
- `announcements` - Platform-wide or college-wide announcements

## Security
- RLS enabled on all tables
- Owner-scoped policies for user data
- Role-based access (student, tpo, admin) enforced via profiles.role
*/

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  avatar_url text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student','tpo','admin')),
  bio text,
  phone text,
  college_id uuid,
  department_id uuid,
  graduation_year int,
  current_skills text[] DEFAULT '{}',
  career_goal text,
  target_companies text[] DEFAULT '{}',
  study_hours_per_day numeric DEFAULT 2,
  experience_level text DEFAULT 'beginner' CHECK (experience_level IN ('beginner','intermediate','advanced')),
  github_username text,
  linkedin_url text,
  portfolio_url text,
  leetcode_username text,
  codechef_username text,
  hackerrank_username text,
  codeforces_username text,
  total_xp int NOT NULL DEFAULT 0,
  current_level int NOT NULL DEFAULT 1,
  streak_days int NOT NULL DEFAULT 0,
  last_active_at timestamptz DEFAULT now(),
  onboarding_completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "tpo_read_profiles" ON profiles;
CREATE POLICY "tpo_read_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('tpo','admin'))
  );

-- ============================================================
-- COLLEGES & DEPARTMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE,
  city text,
  state text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "colleges_select" ON colleges;
CREATE POLICY "colleges_select" ON colleges FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "colleges_insert" ON colleges;
CREATE POLICY "colleges_insert" ON colleges FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "colleges_update" ON colleges;
CREATE POLICY "colleges_update" ON colleges FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "colleges_delete" ON colleges;
CREATE POLICY "colleges_delete" ON colleges FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid REFERENCES colleges(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "departments_select" ON departments;
CREATE POLICY "departments_select" ON departments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "departments_insert" ON departments;
CREATE POLICY "departments_insert" ON departments FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin'))
  );

DROP POLICY IF EXISTS "departments_update" ON departments;
CREATE POLICY "departments_update" ON departments FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin'))
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin'))
  );

DROP POLICY IF EXISTS "departments_delete" ON departments;
CREATE POLICY "departments_delete" ON departments FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- CAREER TRACKS
-- ============================================================
CREATE TABLE IF NOT EXISTS career_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  icon text,
  color text,
  skills_required text[] DEFAULT '{}',
  avg_duration_weeks int,
  difficulty text DEFAULT 'intermediate',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE career_tracks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "career_tracks_select" ON career_tracks;
CREATE POLICY "career_tracks_select" ON career_tracks FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "career_tracks_insert" ON career_tracks;
CREATE POLICY "career_tracks_insert" ON career_tracks FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "career_tracks_update" ON career_tracks;
CREATE POLICY "career_tracks_update" ON career_tracks FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "career_tracks_delete" ON career_tracks;
CREATE POLICY "career_tracks_delete" ON career_tracks FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- ROADMAPS & MILESTONES
-- ============================================================
CREATE TABLE IF NOT EXISTS roadmaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  career_goal text NOT NULL,
  description text,
  career_track_id uuid REFERENCES career_tracks(id),
  target_companies text[] DEFAULT '{}',
  total_weeks int DEFAULT 24,
  xp_reward int DEFAULT 5000,
  completion_percentage numeric DEFAULT 0,
  status text DEFAULT 'active' CHECK (status IN ('active','paused','completed','archived')),
  ai_generated boolean DEFAULT true,
  raw_ai_response jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE roadmaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "roadmaps_select" ON roadmaps;
CREATE POLICY "roadmaps_select" ON roadmaps FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin'))
  );

DROP POLICY IF EXISTS "roadmaps_insert" ON roadmaps;
CREATE POLICY "roadmaps_insert" ON roadmaps FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "roadmaps_update" ON roadmaps;
CREATE POLICY "roadmaps_update" ON roadmaps FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "roadmaps_delete" ON roadmaps;
CREATE POLICY "roadmaps_delete" ON roadmaps FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS roadmap_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id uuid NOT NULL REFERENCES roadmaps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  week_number int NOT NULL,
  milestone_type text DEFAULT 'learning' CHECK (milestone_type IN ('learning','project','interview_prep','assessment','deployment')),
  resources jsonb DEFAULT '[]',
  projects jsonb DEFAULT '[]',
  skills_covered text[] DEFAULT '{}',
  xp_reward int DEFAULT 200,
  is_completed boolean DEFAULT false,
  completed_at timestamptz,
  order_index int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE roadmap_milestones ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "milestones_select" ON roadmap_milestones;
CREATE POLICY "milestones_select" ON roadmap_milestones FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "milestones_insert" ON roadmap_milestones;
CREATE POLICY "milestones_insert" ON roadmap_milestones FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "milestones_update" ON roadmap_milestones;
CREATE POLICY "milestones_update" ON roadmap_milestones FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "milestones_delete" ON roadmap_milestones;
CREATE POLICY "milestones_delete" ON roadmap_milestones FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- GAMIFICATION
-- ============================================================
CREATE TABLE IF NOT EXISTS levels (
  id serial PRIMARY KEY,
  level_number int UNIQUE NOT NULL,
  title text NOT NULL,
  min_xp int NOT NULL,
  max_xp int NOT NULL,
  color text,
  icon text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE levels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "levels_select" ON levels;
CREATE POLICY "levels_select" ON levels FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "levels_insert" ON levels;
CREATE POLICY "levels_insert" ON levels FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "levels_update" ON levels;
CREATE POLICY "levels_update" ON levels FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "levels_delete" ON levels;
CREATE POLICY "levels_delete" ON levels FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE TABLE IF NOT EXISTS xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  category text NOT NULL CHECK (category IN ('github','leetcode','project','milestone','quest','interview','resume','badge','streak','hackathon','certification','other')),
  xp_awarded int NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE xp_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "xp_events_select" ON xp_events;
CREATE POLICY "xp_events_select" ON xp_events FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "xp_events_insert" ON xp_events;
CREATE POLICY "xp_events_insert" ON xp_events FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "xp_events_update" ON xp_events;
CREATE POLICY "xp_events_update" ON xp_events FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "xp_events_delete" ON xp_events;
CREATE POLICY "xp_events_delete" ON xp_events FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  icon text,
  color text,
  rarity text DEFAULT 'common' CHECK (rarity IN ('common','uncommon','rare','epic','legendary')),
  category text,
  criteria jsonb DEFAULT '{}',
  xp_bonus int DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "badges_select" ON badges;
CREATE POLICY "badges_select" ON badges FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "badges_insert" ON badges;
CREATE POLICY "badges_insert" ON badges FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "badges_update" ON badges;
CREATE POLICY "badges_update" ON badges FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "badges_delete" ON badges;
CREATE POLICY "badges_delete" ON badges FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE TABLE IF NOT EXISTS user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  badge_id uuid NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at timestamptz DEFAULT now(),
  UNIQUE(user_id, badge_id)
);

ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_badges_select" ON user_badges;
CREATE POLICY "user_badges_select" ON user_badges FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "user_badges_insert" ON user_badges;
CREATE POLICY "user_badges_insert" ON user_badges FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_badges_update" ON user_badges;
CREATE POLICY "user_badges_update" ON user_badges FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_badges_delete" ON user_badges;
CREATE POLICY "user_badges_delete" ON user_badges FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  quest_type text NOT NULL CHECK (quest_type IN ('daily','weekly','monthly','seasonal','team')),
  category text,
  xp_reward int DEFAULT 100,
  badge_reward uuid REFERENCES badges(id),
  requirements jsonb DEFAULT '{}',
  start_date timestamptz,
  end_date timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "quests_select" ON quests;
CREATE POLICY "quests_select" ON quests FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "quests_insert" ON quests;
CREATE POLICY "quests_insert" ON quests FOR INSERT
  TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "quests_update" ON quests;
CREATE POLICY "quests_update" ON quests FOR UPDATE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "quests_delete" ON quests;
CREATE POLICY "quests_delete" ON quests FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE TABLE IF NOT EXISTS user_quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id uuid NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
  status text DEFAULT 'active' CHECK (status IN ('active','completed','failed','expired')),
  progress jsonb DEFAULT '{}',
  progress_percentage numeric DEFAULT 0,
  assigned_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(user_id, quest_id)
);

ALTER TABLE user_quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_quests_select" ON user_quests;
CREATE POLICY "user_quests_select" ON user_quests FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_quests_insert" ON user_quests;
CREATE POLICY "user_quests_insert" ON user_quests FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_quests_update" ON user_quests;
CREATE POLICY "user_quests_update" ON user_quests FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_quests_delete" ON user_quests;
CREATE POLICY "user_quests_delete" ON user_quests FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- SKILLS & ANALYSIS
-- ============================================================
CREATE TABLE IF NOT EXISTS skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  category text,
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "skills_select" ON skills;
CREATE POLICY "skills_select" ON skills FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "skills_insert" ON skills;
CREATE POLICY "skills_insert" ON skills FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "skills_update" ON skills;
CREATE POLICY "skills_update" ON skills FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "skills_delete" ON skills;
CREATE POLICY "skills_delete" ON skills FOR DELETE
  TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE TABLE IF NOT EXISTS user_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  proficiency int DEFAULT 1 CHECK (proficiency BETWEEN 1 AND 5),
  verified boolean DEFAULT false,
  source text DEFAULT 'self' CHECK (source IN ('self','ai','github','leetcode','resume')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, skill_name)
);

ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_skills_select" ON user_skills;
CREATE POLICY "user_skills_select" ON user_skills FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "user_skills_insert" ON user_skills;
CREATE POLICY "user_skills_insert" ON user_skills FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_skills_update" ON user_skills;
CREATE POLICY "user_skills_update" ON user_skills FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_skills_delete" ON user_skills;
CREATE POLICY "user_skills_delete" ON user_skills FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS skill_gaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  missing_skills jsonb DEFAULT '[]',
  recommendations jsonb DEFAULT '[]',
  gap_score numeric DEFAULT 0,
  target_role text,
  analyzed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE skill_gaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "skill_gaps_select" ON skill_gaps;
CREATE POLICY "skill_gaps_select" ON skill_gaps FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "skill_gaps_insert" ON skill_gaps;
CREATE POLICY "skill_gaps_insert" ON skill_gaps FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skill_gaps_update" ON skill_gaps;
CREATE POLICY "skill_gaps_update" ON skill_gaps FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skill_gaps_delete" ON skill_gaps;
CREATE POLICY "skill_gaps_delete" ON skill_gaps FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS resumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text,
  ats_score numeric,
  ats_analysis jsonb DEFAULT '{}',
  extracted_skills text[] DEFAULT '{}',
  extracted_experience jsonb DEFAULT '[]',
  extracted_education jsonb DEFAULT '[]',
  suggestions jsonb DEFAULT '[]',
  is_primary boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "resumes_select" ON resumes;
CREATE POLICY "resumes_select" ON resumes FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "resumes_insert" ON resumes;
CREATE POLICY "resumes_insert" ON resumes FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "resumes_update" ON resumes;
CREATE POLICY "resumes_update" ON resumes FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "resumes_delete" ON resumes;
CREATE POLICY "resumes_delete" ON resumes FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- PLACEMENT & MOCK INTERVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS placement_readiness (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  overall_score numeric DEFAULT 0,
  technical_score numeric DEFAULT 0,
  project_score numeric DEFAULT 0,
  resume_score numeric DEFAULT 0,
  communication_score numeric DEFAULT 0,
  github_score numeric DEFAULT 0,
  coding_score numeric DEFAULT 0,
  readiness_label text DEFAULT 'Not Ready',
  top_strengths text[] DEFAULT '{}',
  improvement_areas text[] DEFAULT '{}',
  company_fit jsonb DEFAULT '[]',
  analyzed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE placement_readiness ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "placement_select" ON placement_readiness;
CREATE POLICY "placement_select" ON placement_readiness FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "placement_insert" ON placement_readiness;
CREATE POLICY "placement_insert" ON placement_readiness FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "placement_update" ON placement_readiness;
CREATE POLICY "placement_update" ON placement_readiness FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "placement_delete" ON placement_readiness;
CREATE POLICY "placement_delete" ON placement_readiness FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS mock_interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  interview_type text NOT NULL CHECK (interview_type IN ('technical','behavioral','system_design','hr','mixed')),
  role text NOT NULL,
  company text,
  difficulty text DEFAULT 'medium',
  questions jsonb DEFAULT '[]',
  answers jsonb DEFAULT '[]',
  ai_feedback jsonb DEFAULT '{}',
  overall_score numeric,
  duration_minutes int,
  status text DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed')),
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE mock_interviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mock_interviews_select" ON mock_interviews;
CREATE POLICY "mock_interviews_select" ON mock_interviews FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "mock_interviews_insert" ON mock_interviews;
CREATE POLICY "mock_interviews_insert" ON mock_interviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mock_interviews_update" ON mock_interviews;
CREATE POLICY "mock_interviews_update" ON mock_interviews FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mock_interviews_delete" ON mock_interviews;
CREATE POLICY "mock_interviews_delete" ON mock_interviews FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- AI MENTOR
-- ============================================================
CREATE TABLE IF NOT EXISTS mentor_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mentor_conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "mentor_select" ON mentor_conversations;
CREATE POLICY "mentor_select" ON mentor_conversations FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "mentor_insert" ON mentor_conversations;
CREATE POLICY "mentor_insert" ON mentor_conversations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mentor_update" ON mentor_conversations;
CREATE POLICY "mentor_update" ON mentor_conversations FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "mentor_delete" ON mentor_conversations;
CREATE POLICY "mentor_delete" ON mentor_conversations FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  feature text NOT NULL,
  tokens_used int DEFAULT 0,
  cost_usd numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_usage_select" ON ai_usage;
CREATE POLICY "ai_usage_select" ON ai_usage FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "ai_usage_insert" ON ai_usage;
CREATE POLICY "ai_usage_insert" ON ai_usage FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ai_usage_update" ON ai_usage;
CREATE POLICY "ai_usage_update" ON ai_usage FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ai_usage_delete" ON ai_usage;
CREATE POLICY "ai_usage_delete" ON ai_usage FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- INTEGRATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS github_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  github_username text NOT NULL,
  avatar_url text,
  bio text,
  public_repos int DEFAULT 0,
  followers int DEFAULT 0,
  following int DEFAULT 0,
  total_stars int DEFAULT 0,
  total_commits int DEFAULT 0,
  languages jsonb DEFAULT '{}',
  top_repos jsonb DEFAULT '[]',
  contribution_data jsonb DEFAULT '[]',
  quality_score numeric DEFAULT 0,
  last_synced_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE github_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "github_profiles_select" ON github_profiles;
CREATE POLICY "github_profiles_select" ON github_profiles FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "github_profiles_insert" ON github_profiles;
CREATE POLICY "github_profiles_insert" ON github_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "github_profiles_update" ON github_profiles;
CREATE POLICY "github_profiles_update" ON github_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "github_profiles_delete" ON github_profiles;
CREATE POLICY "github_profiles_delete" ON github_profiles FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS coding_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  platform text NOT NULL CHECK (platform IN ('leetcode','codechef','hackerrank','codeforces')),
  username text NOT NULL,
  rating int,
  rank text,
  problems_solved int DEFAULT 0,
  easy_solved int DEFAULT 0,
  medium_solved int DEFAULT 0,
  hard_solved int DEFAULT 0,
  badges_earned int DEFAULT 0,
  contests_participated int DEFAULT 0,
  raw_data jsonb DEFAULT '{}',
  quality_score numeric DEFAULT 0,
  last_synced_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, platform)
);

ALTER TABLE coding_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "coding_profiles_select" ON coding_profiles;
CREATE POLICY "coding_profiles_select" ON coding_profiles FOR SELECT
  TO authenticated USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin')));

DROP POLICY IF EXISTS "coding_profiles_insert" ON coding_profiles;
CREATE POLICY "coding_profiles_insert" ON coding_profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "coding_profiles_update" ON coding_profiles;
CREATE POLICY "coding_profiles_update" ON coding_profiles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "coding_profiles_delete" ON coding_profiles;
CREATE POLICY "coding_profiles_delete" ON coding_profiles FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'info' CHECK (type IN ('info','success','warning','error','achievement','quest','mentor')),
  link text,
  is_read boolean DEFAULT false,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select" ON notifications;
CREATE POLICY "notifications_select" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert" ON notifications;
CREATE POLICY "notifications_insert" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update" ON notifications;
CREATE POLICY "notifications_update" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete" ON notifications;
CREATE POLICY "notifications_delete" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text NOT NULL,
  type text DEFAULT 'general' CHECK (type IN ('general','college','department','system')),
  college_id uuid REFERENCES colleges(id),
  department_id uuid REFERENCES departments(id),
  is_published boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "announcements_select" ON announcements;
CREATE POLICY "announcements_select" ON announcements FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "announcements_insert" ON announcements;
CREATE POLICY "announcements_insert" ON announcements FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('tpo','admin'))
  );

DROP POLICY IF EXISTS "announcements_update" ON announcements;
CREATE POLICY "announcements_update" ON announcements FOR UPDATE
  TO authenticated USING (auth.uid() = author_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (auth.uid() = author_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "announcements_delete" ON announcements;
CREATE POLICY "announcements_delete" ON announcements FOR DELETE
  TO authenticated USING (auth.uid() = author_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_college ON profiles(college_id);
CREATE INDEX IF NOT EXISTS idx_profiles_xp ON profiles(total_xp DESC);
CREATE INDEX IF NOT EXISTS idx_xp_events_user ON xp_events(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_roadmaps_user ON roadmaps(user_id);
CREATE INDEX IF NOT EXISTS idx_milestones_roadmap ON roadmap_milestones(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_mentor_user_session ON mentor_conversations(user_id, session_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);

-- ============================================================
-- SEED: LEVELS
-- ============================================================
INSERT INTO levels (level_number, title, min_xp, max_xp, color, icon) VALUES
  (1, 'Novice', 0, 499, '#94a3b8', '🌱'),
  (2, 'Apprentice', 500, 1499, '#22c55e', '⚡'),
  (3, 'Developer', 1500, 3499, '#3b82f6', '💻'),
  (4, 'Engineer', 3500, 6999, '#8b5cf6', '🔧'),
  (5, 'Senior Engineer', 7000, 12999, '#f59e0b', '🏆'),
  (6, 'Lead Engineer', 13000, 22999, '#ef4444', '🚀'),
  (7, 'Architect', 23000, 37999, '#06b6d4', '🏛️'),
  (8, 'Principal', 38000, 59999, '#ec4899', '⭐'),
  (9, 'Distinguished', 60000, 89999, '#f97316', '💫'),
  (10, 'Legendary', 90000, 999999, '#fbbf24', '👑')
ON CONFLICT (level_number) DO NOTHING;

-- ============================================================
-- SEED: BADGES
-- ============================================================
INSERT INTO badges (name, slug, description, icon, color, rarity, category, xp_bonus) VALUES
  ('First Steps', 'first-steps', 'Completed your profile and onboarding', '🌟', '#22c55e', 'common', 'onboarding', 50),
  ('Code Starter', 'code-starter', 'Solved your first coding problem', '💡', '#3b82f6', 'common', 'coding', 100),
  ('GitHub Pioneer', 'github-pioneer', 'Connected your GitHub profile', '🐙', '#1f2937', 'common', 'github', 150),
  ('Roadmap Forged', 'roadmap-forged', 'Generated your first AI roadmap', '🗺️', '#8b5cf6', 'uncommon', 'roadmap', 200),
  ('Streak Warrior', 'streak-warrior', 'Maintained a 7-day streak', '🔥', '#ef4444', 'uncommon', 'streak', 300),
  ('Interview Ready', 'interview-ready', 'Completed 5 mock interviews', '🎤', '#f59e0b', 'rare', 'interview', 500),
  ('Resume Pro', 'resume-pro', 'Achieved 90+ ATS score on resume', '📄', '#06b6d4', 'rare', 'resume', 400),
  ('Project Builder', 'project-builder', 'Completed 3 milestone projects', '🏗️', '#ec4899', 'rare', 'project', 600),
  ('100 Commits', '100-commits', 'Made 100 GitHub commits', '⚡', '#f97316', 'epic', 'github', 1000),
  ('Placement Ready', 'placement-ready', 'Achieved 80%+ placement readiness', '🎯', '#fbbf24', 'epic', 'placement', 1500),
  ('Open Source Hero', 'open-source-hero', 'Contributed to open source projects', '🌐', '#22c55e', 'epic', 'github', 1200),
  ('LeetCode Champion', 'leetcode-champion', 'Solved 200+ LeetCode problems', '🏆', '#f59e0b', 'legendary', 'coding', 2000)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- SEED: CAREER TRACKS
-- ============================================================
INSERT INTO career_tracks (title, slug, description, icon, color, avg_duration_weeks, difficulty) VALUES
  ('Full Stack Web Development', 'fullstack-web', 'Master frontend and backend web development', '🌐', '#3b82f6', 24, 'intermediate'),
  ('Frontend Engineering', 'frontend', 'React, TypeScript, UI/UX and modern web', '🎨', '#ec4899', 20, 'beginner'),
  ('Backend Engineering', 'backend', 'APIs, databases, microservices, cloud', '⚙️', '#f59e0b', 22, 'intermediate'),
  ('Machine Learning & AI', 'ml-ai', 'Python, ML algorithms, deep learning, LLMs', '🤖', '#8b5cf6', 28, 'advanced'),
  ('DevOps & Cloud', 'devops', 'CI/CD, Docker, Kubernetes, AWS/GCP/Azure', '☁️', '#06b6d4', 24, 'advanced'),
  ('Android Development', 'android', 'Kotlin, Jetpack Compose, Android SDK', '📱', '#22c55e', 20, 'intermediate'),
  ('iOS Development', 'ios', 'Swift, SwiftUI, iOS SDK', '🍎', '#94a3b8', 22, 'intermediate'),
  ('Data Science & Analytics', 'data-science', 'Python, SQL, statistics, visualization', '📊', '#ef4444', 26, 'intermediate'),
  ('Cybersecurity', 'cybersecurity', 'Ethical hacking, network security, cryptography', '🔐', '#1f2937', 28, 'advanced'),
  ('Blockchain Development', 'blockchain', 'Solidity, Web3, smart contracts, DeFi', '⛓️', '#f97316', 24, 'advanced')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- SEED: QUESTS
-- ============================================================
INSERT INTO quests (title, description, quest_type, category, xp_reward, requirements) VALUES
  ('Daily Coder', 'Solve at least 1 coding problem today', 'daily', 'coding', 50, '{"problems_to_solve": 1}'),
  ('GitHub Active', 'Make at least 1 GitHub commit today', 'daily', 'github', 75, '{"commits_required": 1}'),
  ('Mentor Chat', 'Have a conversation with your AI mentor', 'daily', 'mentor', 30, '{"messages_required": 3}'),
  ('Weekly Grind', 'Solve 10 coding problems this week', 'weekly', 'coding', 300, '{"problems_to_solve": 10}'),
  ('Project Milestone', 'Complete a roadmap milestone this week', 'weekly', 'project', 500, '{"milestones_to_complete": 1}'),
  ('Code Review Week', 'Push 5 GitHub commits this week', 'weekly', 'github', 400, '{"commits_required": 5}'),
  ('Interview Prep Month', 'Complete 4 mock interviews this month', 'monthly', 'interview', 1500, '{"interviews_required": 4}'),
  ('Resume Boost Month', 'Improve your ATS score by 10 points', 'monthly', 'resume', 1000, '{"ats_improvement": 10}')
ON CONFLICT DO NOTHING;
