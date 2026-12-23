const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
}

export async function generateWithGemini(
  prompt: string,
  systemInstruction?: string,
  history?: GeminiMessage[]
): Promise<string> {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const messages: GeminiMessage[] = history ? [...history] : [];
  messages.push({ role: 'user', parts: [{ text: prompt }] });

  const body: Record<string, unknown> = {
    contents: messages,
    generationConfig: {
      temperature: 0.7,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 8192,
    },
  };

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const response = await fetch(`${GEMINI_BASE_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${error}`);
  }

  const data: GeminiResponse = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
}

export async function generateRoadmap(params: {
  career_goal: string;
  current_skills: string[];
  experience_level: string;
  study_hours_per_day: number;
  target_companies: string[];
  github_username?: string;
  interests?: string[];
}): Promise<Record<string, unknown>> {
  const prompt = `Generate a detailed, personalized AI career roadmap for the following profile:

Career Goal: ${params.career_goal}
Current Skills: ${params.current_skills.join(', ') || 'None specified'}
Experience Level: ${params.experience_level}
Study Hours Per Day: ${params.study_hours_per_day}
Target Companies: ${params.target_companies.join(', ') || 'General tech companies'}
GitHub: ${params.github_username || 'Not provided'}

Create a comprehensive 24-week roadmap with:
1. 8-12 milestones grouped by phase
2. Each milestone should include: title, description, week_number, milestone_type (learning/project/interview_prep/assessment/deployment), skills_covered, xp_reward (100-500), resources (array of {title, url, type}), projects (array of {title, description, tech_stack})
3. Progressive difficulty curve
4. Real-world projects relevant to the career goal
5. Interview preparation milestones
6. Adaptive based on experience level

Return as valid JSON in this exact structure:
{
  "title": "roadmap title",
  "description": "brief overview",
  "total_weeks": 24,
  "phases": [
    {
      "phase_number": 1,
      "phase_title": "Foundation",
      "weeks": "1-6",
      "description": "phase overview",
      "milestones": [
        {
          "title": "milestone title",
          "description": "detailed description",
          "week_number": 1,
          "milestone_type": "learning",
          "skills_covered": ["skill1", "skill2"],
          "xp_reward": 200,
          "resources": [{"title": "Resource Name", "url": "https://example.com", "type": "documentation"}],
          "projects": [{"title": "Project Name", "description": "Build X using Y", "tech_stack": ["React", "Node.js"]}]
        }
      ]
    }
  ]
}`;

  const response = await generateWithGemini(prompt, 'You are an expert career counselor and technical educator. Always respond with valid JSON only, no markdown formatting.');
  
  try {
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse roadmap response from AI');
  }
}

export async function analyzeResume(resumeText: string, careerGoal: string): Promise<Record<string, unknown>> {
  const prompt = `Analyze this resume for ATS compatibility and provide detailed feedback:

Career Goal: ${careerGoal}
Resume Content:
${resumeText}

Provide analysis as JSON:
{
  "ats_score": 75,
  "keyword_match": 65,
  "formatting_score": 80,
  "content_score": 70,
  "extracted_skills": ["skill1", "skill2"],
  "missing_keywords": ["keyword1", "keyword2"],
  "strengths": ["strength1"],
  "weaknesses": ["weakness1"],
  "suggestions": [
    {"type": "keyword", "message": "Add X keyword", "priority": "high"},
    {"type": "format", "message": "Use bullet points", "priority": "medium"}
  ],
  "extracted_experience": [{"company": "X", "role": "Y", "duration": "Z"}],
  "extracted_education": [{"degree": "X", "institution": "Y", "year": "Z"}]
}`;

  const response = await generateWithGemini(prompt, 'You are an expert ATS resume analyzer and career consultant. Always respond with valid JSON only.');
  
  try {
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse resume analysis response');
  }
}

export async function generateSkillGapAnalysis(params: {
  current_skills: string[];
  career_goal: string;
  experience_level: string;
  target_companies: string[];
}): Promise<Record<string, unknown>> {
  const prompt = `Analyze the skill gap for this profile:

Career Goal: ${params.career_goal}
Current Skills: ${params.current_skills.join(', ')}
Experience Level: ${params.experience_level}
Target Companies: ${params.target_companies.join(', ')}

Return JSON:
{
  "gap_score": 65,
  "target_role": "Software Engineer",
  "missing_skills": [
    {"skill": "System Design", "importance": "critical", "estimated_weeks": 4, "resources": [{"title": "X", "url": "Y"}]},
    {"skill": "TypeScript", "importance": "high", "estimated_weeks": 2, "resources": []}
  ],
  "recommendations": [
    {"title": "Learn X first", "reason": "Required for target role", "priority": 1}
  ],
  "readiness_percentage": 35
}`;

  const response = await generateWithGemini(prompt, 'You are a technical skills assessment expert. Always respond with valid JSON only.');
  
  try {
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse skill gap analysis');
  }
}

export async function generateMockInterview(params: {
  role: string;
  company?: string;
  interview_type: string;
  difficulty: string;
  num_questions: number;
}): Promise<Array<{ question: string; type: string; expected_answer: string; follow_ups: string[] }>> {
  const prompt = `Generate ${params.num_questions} ${params.interview_type} interview questions for:
Role: ${params.role}
Company: ${params.company || 'General tech company'}
Difficulty: ${params.difficulty}

Return JSON array:
[
  {
    "question": "Tell me about yourself",
    "type": "behavioral",
    "expected_answer": "Key points to cover...",
    "follow_ups": ["Follow-up question 1", "Follow-up question 2"]
  }
]`;

  const response = await generateWithGemini(prompt, 'You are an expert technical interviewer. Always respond with valid JSON only.');
  
  try {
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    throw new Error('Failed to parse interview questions');
  }
}

export async function evaluateInterviewAnswer(
  question: string,
  answer: string,
  role: string
): Promise<{ score: number; feedback: string; improvements: string[] }> {
  const prompt = `Evaluate this interview answer:
Question: ${question}
Role: ${role}
Candidate's Answer: ${answer}

Return JSON:
{
  "score": 75,
  "feedback": "Your answer was clear but lacked specific examples...",
  "improvements": ["Add STAR format", "Include specific metrics"]
}`;

  const response = await generateWithGemini(prompt, 'You are an expert interview coach. Always respond with valid JSON only.');
  
  try {
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { score: 70, feedback: 'Good attempt. Consider adding more specifics.', improvements: [] };
  }
}
