import { z } from "zod";
import { generateWithOpenCode } from "@/lib/opencode/client";

// Zod schemas for AI response validation
export const CategoryScoreSchema = z.object({
  category: z.enum([
    "TECHNICAL_SKILLS",
    "PROJECTS_EXPERIENCE",
    "STRUCTURE_READABILITY",
    "ROLE_ALIGNMENT",
    "WRITING_CLARITY",
  ]),
  score: z.number().min(0).max(100),
  reasoning: z.string(),
  strengths: z.array(z.string()).default([]),
  areasToImprove: z.array(z.string()).default([]),
});

export const RecommendationSchema = z.object({
  section: z.enum([
    "Summary",
    "Skills",
    "Experience",
    "Projects",
    "Education",
    "Certifications",
    "General",
  ]),
  priority: z.enum(["HIGH", "MEDIUM", "LOW"]),
  issue: z.string(),
  explanation: z.string(),
  suggestion: z.string(),
  originalSnippet: z.string().optional().default(""),
  improvedSnippet: z.string().optional().default(""),
});

export const ATSReadinessSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string(),
  standardHeadingsFound: z.array(z.string()).default([]),
  formattingRisks: z.array(z.string()).default([]),
  actionableFixes: z.array(z.string()).default([]),
});

export const RoleAlignmentSchema = z.object({
  targetRole: z.string(),
  alignmentSummary: z.string(),
  matchedSkills: z.array(z.string()).default([]),
  missingOrRecommendedSkills: z.array(z.string()).default([]),
  jobDescriptionFitPercentage: z.number().min(0).max(100).optional(),
});

export const FreshGradAnalysisSchema = z.object({
  academicProjectStrengths: z.string().optional(),
  growthPotential: z.string().optional(),
  entryLevelAdvice: z.string().optional(),
});

export const SuggestedProfileUpdatesSchema = z.object({
  title: z.string().optional(),
  bio: z.string().optional(),
  category: z.string().optional(),
  skillsToAdd: z.array(z.string()).default([]),
});

export const CVAnalysisResponseSchema = z.object({
  summaryFeedback: z.string(),
  categoryScores: z.array(CategoryScoreSchema),
  roleAlignment: RoleAlignmentSchema,
  atsReadiness: ATSReadinessSchema,
  freshGradAnalysis: FreshGradAnalysisSchema.optional(),
  recommendations: z.array(RecommendationSchema),
  suggestedProfileUpdates: SuggestedProfileUpdatesSchema.optional(),
});

export type CVAnalysisResponse = z.infer<typeof CVAnalysisResponseSchema>;

export interface CVReviewInput {
  cvText: string;
  targetRole: string;
  experienceLevel: "FRESH_GRAD" | "JUNIOR" | "MID" | "SENIOR" | "LEAD";
  specialization?: string;
  workArrangement?: "REMOTE" | "HYBRID" | "ONSITE" | "ANY";
  targetJobDescription?: string;
  fileName?: string;
}

export interface CalculatedReviewResult {
  overallScore: number;
  scoreLabel: "Strong" | "Good" | "Needs Improvement" | "Significant Improvement Needed";
  summaryFeedback: string;
  categoryScores: {
    category: string;
    score: number;
    weight: number;
    weightedScore: number;
    reasoning: string;
    strengths: string[];
    areasToImprove: string[];
  }[];
  roleAlignment: z.infer<typeof RoleAlignmentSchema>;
  atsReadiness: z.infer<typeof ATSReadinessSchema>;
  freshGradAnalysis?: z.infer<typeof FreshGradAnalysisSchema>;
  recommendations: z.infer<typeof RecommendationSchema>[];
  suggestedProfileUpdates?: z.infer<typeof SuggestedProfileUpdatesSchema>;
  rawAnalysis: CVAnalysisResponse;
  tokenUsage: number;
  latencyMs: number;
  modelUsed: string;
}

export const CATEGORY_WEIGHTS: Record<string, number> = {
  TECHNICAL_SKILLS: 0.30,
  PROJECTS_EXPERIENCE: 0.25,
  STRUCTURE_READABILITY: 0.20,
  ROLE_ALIGNMENT: 0.15,
  WRITING_CLARITY: 0.10,
};

export function getScoreLabel(score: number): "Strong" | "Good" | "Needs Improvement" | "Significant Improvement Needed" {
  if (score >= 85) return "Strong";
  if (score >= 70) return "Good";
  if (score >= 55) return "Needs Improvement";
  return "Significant Improvement Needed";
}

/**
 * Builds prompt for OpenCode AI following recruitment engineering standards
 */
export function buildCVReviewPrompt(input: CVReviewInput): string {
  const isFreshGradOrJunior =
    input.experienceLevel === "FRESH_GRAD" || input.experienceLevel === "JUNIOR";

  return `You are a Principal Technical Recruiter and Senior Engineering Hiring Manager at Solusiku, Indonesia's leading IT freelance & talent marketplace.
Your task is to conduct an in-depth, rigorous, fair, and actionable evaluation of the candidate's CV for the target role: "${input.targetRole}".

=== CANDIDATE TARGET PARAMETERS ===
- Target IT Role: ${input.targetRole}
- Experience Level: ${input.experienceLevel} (${
    isFreshGradOrJunior
      ? "IMPORTANT: Fresh Graduate / Junior Developer. DO NOT penalize for lack of 5+ years enterprise experience. Assess based on foundational CS knowledge, academic/capstone projects, personal GitHub projects, hackathons, modern tech stack aptitude, and problem-solving readiness."
      : "Experienced professional. Assess based on architectural impact, technical leadership, measurable business metrics (STAR method), and senior-level depth."
  })
- Specialization: ${input.specialization || "General IT / Software Engineering"}
- Work Arrangement: ${input.workArrangement || "ANY"}
${
  input.targetJobDescription
    ? `=== TARGET JOB DESCRIPTION / VACANCY REQUIREMENTS ===\n${input.targetJobDescription}\n`
    : ""
}

=== CANDIDATE EXTRACTED CV CONTENT ===
${input.cvText}

=== EVALUATION CRITERIA & WEIGHTS ===
1. TECHNICAL_SKILLS (Weight: 30%):
   - Relevance and modern currency of technical skills for the target role "${input.targetRole}".
   - Languages, frameworks, databases, cloud, tools, and libraries.
   - Separation of proficient vs familiar tools.

2. PROJECTS_EXPERIENCE (Weight: 25%):
   - Evidence-based achievements, problem statements, technical architecture, and impact.
   - Use of STAR method (Situation, Task, Action, Result) with quantitative metrics.
   ${isFreshGradOrJunior ? "- For fresh grads: Evaluate capstone, academic projects, side projects, open-source or campus lab work fairly." : ""}

3. STRUCTURE_READABILITY (Weight: 20%):
   - Information hierarchy, reverse chronological ordering, clear section headers, concise bullet points.
   - ATS friendliness: readable formatting without tables, graphics, or convoluted multi-column layouts that break ATS parsers.

4. ROLE_ALIGNMENT (Weight: 15%):
   - Match between candidate profile and target role "${input.targetRole}".
   ${input.targetJobDescription ? "- Direct alignment with the provided Job Description." : ""}
   - Identify specific matched skills and critical missing skills needed to succeed.

5. WRITING_CLARITY (Weight: 10%):
   - Action verbs (e.g. "Architected", "Engineered", "Optimized", "Spearheaded").
   - Elimination of passive voice, buzzwords, and vague phrases.
   - Professional language (English or formal Indonesian as appropriate).

=== ACTIONABLE IMPROVEMENTS REQUIREMENT ===
Provide concrete recommendations with:
- "issue": Brief description of what is weak or missing.
- "explanation": Why it matters to tech recruiters or engineering managers.
- "suggestion": Exact advice on how to improve.
- "originalSnippet": The candidate's current text or relevant excerpt from the CV.
- "improvedSnippet": A polished, production-ready rewritten version using strong action verbs, technical specifics, and quantifiable impact.

=== SUGGESTED PROFILE UPDATES (SOLUSIKU TALENT PROFILE) ===
Provide recommended updates for the candidate's Solusiku freelance profile:
- A catchy, professional headline/title.
- An engaging 2-3 paragraph professional bio.
- Key categorized skills.

=== STRICT OUTPUT REQUIREMENT ===
Respond ONLY with a valid JSON object matching the following structure without markdown formatting or introductory text:
{
  "summaryFeedback": "Comprehensive 2-3 paragraph executive summary of the CV evaluation in Indonesian or professional English...",
  "categoryScores": [
    {
      "category": "TECHNICAL_SKILLS",
      "score": 80,
      "reasoning": "Explanation of score...",
      "strengths": ["...", "..."],
      "areasToImprove": ["...", "..."]
    },
    {
      "category": "PROJECTS_EXPERIENCE",
      "score": 75,
      "reasoning": "Explanation of score...",
      "strengths": ["...", "..."],
      "areasToImprove": ["...", "..."]
    },
    {
      "category": "STRUCTURE_READABILITY",
      "score": 85,
      "reasoning": "Explanation of score...",
      "strengths": ["...", "..."],
      "areasToImprove": ["...", "..."]
    },
    {
      "category": "ROLE_ALIGNMENT",
      "score": 70,
      "reasoning": "Explanation of score...",
      "strengths": ["...", "..."],
      "areasToImprove": ["...", "..."]
    },
    {
      "category": "WRITING_CLARITY",
      "score": 80,
      "reasoning": "Explanation of score...",
      "strengths": ["...", "..."],
      "areasToImprove": ["...", "..."]
    }
  ],
  "roleAlignment": {
    "targetRole": "${input.targetRole}",
    "alignmentSummary": "Analysis of alignment with target role...",
    "matchedSkills": ["Skill 1", "Skill 2"],
    "missingOrRecommendedSkills": ["Missing Skill 1", "Missing Skill 2"],
    "jobDescriptionFitPercentage": 75
  },
  "atsReadiness": {
    "score": 82,
    "summary": "ATS readability summary...",
    "standardHeadingsFound": ["Summary", "Skills", "Experience", "Education"],
    "formattingRisks": ["Risk or warning if any"],
    "actionableFixes": ["Actionable fix 1", "Actionable fix 2"]
  },
  "freshGradAnalysis": {
    "academicProjectStrengths": "Analysis of university/capstone projects...",
    "growthPotential": "Assessment of learning curve and adaptability...",
    "entryLevelAdvice": "Advice for standing out as junior candidate..."
  },
  "recommendations": [
    {
      "section": "Experience",
      "priority": "HIGH",
      "issue": "Lack of quantifiable impact in previous role",
      "explanation": "Tech recruiters want to see measurable outcomes rather than routine duty lists.",
      "suggestion": "Rewrite with STAR method showing exact percentage or metric improvements.",
      "originalSnippet": "Worked on backend API for order processing.",
      "improvedSnippet": "Architected and refactored high-throughput order processing REST API using Go and PostgreSQL, reducing latency by 38% and supporting 15,000+ daily transactions."
    }
  ],
  "suggestedProfileUpdates": {
    "title": "Full Stack Developer | React, Node.js & Cloud",
    "bio": "Enthusiastic and results-driven software engineer with proven experience in building scalable web applications...",
    "category": "Web Development",
    "skillsToAdd": ["React", "TypeScript", "Node.js", "Docker", "PostgreSQL"]
  }
}`;
}

/**
 * Extracts and cleans JSON string from LLM output
 */
export function extractJsonFromResponse(rawText: string): string {
  let cleaned = rawText.trim();

  // Strip markdown code fences if present: ```json ... ```
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, "");
    cleaned = cleaned.replace(/\n?```\s*$/, "");
  }

  // Find first { and last }
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  return cleaned.trim();
}

/**
 * Executes CV Analysis using OpenCode and calculates deterministic weighted scores
 */
export async function analyzeCVWithOpenCode(input: CVReviewInput): Promise<CalculatedReviewResult> {
  const prompt = buildCVReviewPrompt(input);

  // Call OpenCode API
  const aiResult = await generateWithOpenCode(prompt);

  // Parse and validate with Zod
  const jsonString = extractJsonFromResponse(aiResult.text);
  let parsedJson: any;

  try {
    parsedJson = JSON.parse(jsonString);
  } catch (err: any) {
    throw new Error(
      `Gagal memproses keluaran analisis OpenCode: format JSON tidak valid. Cuplikan teks AI: ${aiResult.text.slice(0, 300)}`
    );
  }

  const validationResult = CVAnalysisResponseSchema.safeParse(parsedJson);
  if (!validationResult.success) {
    const errorDetails = validationResult.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join(", ");
    throw new Error(`Validasi skema respon AI gagal: ${errorDetails}`);
  }

  const data = validationResult.data;

  // Calculate weighted score deterministically in application code
  let overallScore = 0;
  const calculatedCategoryScores = data.categoryScores.map((cat) => {
    const weight = CATEGORY_WEIGHTS[cat.category] ?? 0.20;
    const weightedScore = cat.score * weight;
    overallScore += weightedScore;

    return {
      category: cat.category,
      score: Math.round(cat.score * 10) / 10,
      weight,
      weightedScore: Math.round(weightedScore * 10) / 10,
      reasoning: cat.reasoning,
      strengths: cat.strengths,
      areasToImprove: cat.areasToImprove,
    };
  });

  overallScore = Math.round(overallScore * 10) / 10;
  const scoreLabel = getScoreLabel(overallScore);

  return {
    overallScore,
    scoreLabel,
    summaryFeedback: data.summaryFeedback,
    categoryScores: calculatedCategoryScores,
    roleAlignment: data.roleAlignment,
    atsReadiness: data.atsReadiness,
    freshGradAnalysis: data.freshGradAnalysis,
    recommendations: data.recommendations,
    suggestedProfileUpdates: data.suggestedProfileUpdates,
    rawAnalysis: data,
    tokenUsage: aiResult.tokenUsage,
    latencyMs: aiResult.latencyMs,
    modelUsed: aiResult.modelUsed,
  };
}
