import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { buildRepoContextPrompt } from './analyzer.service.js';

let aiClient = null;

function getClient() {
  if (!env.geminiApiKey) {
    throw new ApiError(500, 'GEMINI_API_KEY is not configured on the server.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return aiClient;
}

async function generateText(prompt, systemInstruction) {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: systemInstruction ? { systemInstruction } : undefined,
    });
    return response.text || '';
  } catch (err) {
    throw new ApiError(502, `Gemini API request failed: ${err.message}`);
  }
}

export async function summarizeArchitecture(analysis) {
  const context = buildRepoContextPrompt(analysis);
  const prompt = `Analyze the following repository and return a JSON object (no markdown code fences) with exact keys:
{
  "purpose": "2-3 sentence summary of what this repository does",
  "architecture": "2-3 sentence summary of its architecture, data flow, and patterns",
  "majorComponents": ["component 1", "component 2", "..."],
  "entryPoints": ["file/path1", "file/path2"]
}

Repository Context:
${context}`;

  const raw = await generateText(
    prompt,
    'You are a senior software architect. Respond strictly with valid JSON grounded only in the provided repository context.'
  );

  try {
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return {
      purpose: parsed.purpose || 'Summary unavailable.',
      architecture: parsed.architecture || 'Architecture summary unavailable.',
      majorComponents: Array.isArray(parsed.majorComponents) ? parsed.majorComponents : [],
      entryPoints: Array.isArray(parsed.entryPoints) ? parsed.entryPoints : [],
    };
  } catch {
    return {
      purpose: raw.slice(0, 400),
      architecture: 'See Interactive Q&A for detailed architecture breakdown.',
      majorComponents: analysis.treeSummary?.topLevelEntries || [],
      entryPoints: [],
    };
  }
}

export async function answerCodebaseQuestion(analysis, question, history = []) {
  const context = buildRepoContextPrompt(analysis);
  const recentHistory = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Developer' : 'RepoMind'}: ${m.content}`)
    .join('\n\n');

  const prompt = `Repository Context:
${context}

${recentHistory ? `Conversation History:\n${recentHistory}\n\n` : ''}Developer Question:
${question}

Instructions:
- Answer clearly and concisely using Markdown.
- Cite exact file paths from the repository context when explaining modules, routes, functions, or configs.
- If a detail is not present in the retrieved files, state clearly what is missing rather than guessing.`;

  const answer = await generateText(
    prompt,
    'You are RepoMind, an AI codebase intelligence assistant. Ground every answer strictly in the analysed repository files and metadata.'
  );

  // Extract referenced file paths mentioned in the answer
  const knownPaths = new Set([
    ...(analysis.treeSummary?.filePaths || []),
    ...(analysis.keyFiles || []).map((f) => f.path),
  ]);
  const referencedFiles = Array.from(knownPaths).filter((p) => answer.includes(p)).slice(0, 8);

  return { answer, referencedFiles };
}

export async function generateReadmeMarkdown(analysis) {
  const context = buildRepoContextPrompt(analysis);
  const prompt = `Generate a clean, accurate, production-grade README.md for this repository based strictly on the analysed context below.
Include:
1. Project Title & concise overview
2. Key Features
3. Tech Stack
4. Project Structure
5. Installation & Setup Instructions (grounded in actual config/package files)
6. Usage / API or Scripts overview

Output only raw Markdown for README.md.

Repository Context:
${context}`;

  return generateText(
    prompt,
    'You are an expert technical writer generating an accurate README.md grounded strictly in the repository context.'
  );
}

export async function generateContextMarkdown(analysis, developerNotes = {}) {
  const context = buildRepoContextPrompt(analysis);
  const { completedWork = '', pendingTasks = '', technicalDecisions = '' } = developerNotes;

  const prompt = `Generate a persistent \`context.md\` file designed to preserve essential project knowledge when starting a new AI-assisted development session.

Include clearly structured Markdown sections:
1. Project Overview & Purpose
2. Repository & Branch Snapshot (${analysis.owner}/${analysis.repo} @ ${analysis.branch})
3. Tech Stack & Key Dependencies
4. Architecture & Important Folders/Modules
5. Technical Decisions (include both inferred from codebase and any developer-supplied notes)
6. Current Development Progress (Completed Work & Pending Tasks)
7. Guidance for Next AI Assistant Session

Developer-Provided Notes:
- Completed Work: ${completedWork || 'None provided'}
- Pending Tasks: ${pendingTasks || 'None provided'}
- Technical Decisions: ${technicalDecisions || 'None provided'}

Repository Context:
${context}

Output only raw Markdown for context.md.`;

  return generateText(
    prompt,
    'You are RepoMind Context Manager. Create a concise, high-signal context.md that lets any AI coding assistant resume work immediately.'
  );
}
