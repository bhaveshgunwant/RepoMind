import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDatabaseConnected } from '../config/db.js';
import { RepositoryAnalysis } from '../models/RepositoryAnalysis.js';
import { ChatSession } from '../models/ChatSession.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const ANALYSES_FILE = path.join(DATA_DIR, 'analyses.json');
const CHATS_FILE = path.join(DATA_DIR, 'chats.json');

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, data) {
  await ensureDataDir();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

export async function saveAnalysis(doc) {
  if (isDatabaseConnected()) {
    const updated = await RepositoryAnalysis.findOneAndUpdate(
      { analysisId: doc.analysisId },
      doc,
      { upsert: true, new: true }
    ).lean();
    return updated;
  }

  const all = await readJson(ANALYSES_FILE, []);
  const now = new Date().toISOString();
  const idx = all.findIndex((item) => item.analysisId === doc.analysisId);
  const record = { ...doc, updatedAt: now, createdAt: idx >= 0 ? all[idx].createdAt : now };
  if (idx >= 0) all[idx] = record;
  else all.unshift(record);
  await writeJson(ANALYSES_FILE, all.slice(0, 50));
  return record;
}

export async function getAnalysisById(analysisId) {
  if (isDatabaseConnected()) {
    return RepositoryAnalysis.findOne({ analysisId }).lean();
  }
  const all = await readJson(ANALYSES_FILE, []);
  return all.find((item) => item.analysisId === analysisId) || null;
}

export async function listAnalyses(limit = 15) {
  if (isDatabaseConnected()) {
    return RepositoryAnalysis.find({})
      .sort({ updatedAt: -1 })
      .limit(limit)
      .select('analysisId owner repo repoUrl branch techStack metadata.description updatedAt createdAt')
      .lean();
  }
  const all = await readJson(ANALYSES_FILE, []);
  return all.slice(0, limit).map((a) => ({
    analysisId: a.analysisId,
    owner: a.owner,
    repo: a.repo,
    repoUrl: a.repoUrl,
    branch: a.branch,
    techStack: a.techStack,
    metadata: { description: a.metadata?.description || '' },
    updatedAt: a.updatedAt,
    createdAt: a.createdAt,
  }));
}

export async function getChatMessages(analysisId) {
  if (isDatabaseConnected()) {
    const session = await ChatSession.findOne({ analysisId }).lean();
    return session?.messages || [];
  }
  const chats = await readJson(CHATS_FILE, {});
  return chats[analysisId] || [];
}

export async function appendChatMessages(analysisId, newMessages) {
  if (isDatabaseConnected()) {
    const session = await ChatSession.findOneAndUpdate(
      { analysisId },
      { $push: { messages: { $each: newMessages } } },
      { upsert: true, new: true }
    ).lean();
    return session.messages;
  }
  const chats = await readJson(CHATS_FILE, {});
  const existing = chats[analysisId] || [];
  chats[analysisId] = [...existing, ...newMessages];
  await writeJson(CHATS_FILE, chats);
  return chats[analysisId];
}

export async function clearChatMessages(analysisId) {
  if (isDatabaseConnected()) {
    await ChatSession.findOneAndUpdate({ analysisId }, { $set: { messages: [] } });
    return [];
  }
  const chats = await readJson(CHATS_FILE, {});
  chats[analysisId] = [];
  await writeJson(CHATS_FILE, chats);
  return [];
}
