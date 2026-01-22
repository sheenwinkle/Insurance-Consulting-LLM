import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { config } from '../config.js';
import db from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';
import { compareProductsByNameStandalone } from '../tools/compareStandalone.js';

const router = express.Router();

const compareLLM = new ChatGoogleGenerativeAI({
  modelName: config.gemini.model,
  temperature: 0.3,
  apiKey: config.gemini.apiKey
});

function extractNameCandidates(text) {
  const raw = String(text || '');
  const replaced = raw
    .replace(/\s+vs\s+/gi, ',')
    .replace(/\sand\s/gi, ',')
    .replace(/[、，,;；|]/g, ',')
    // Basic Chinese connectors as separators
    .replace(/与|和/gi, ',')
    .replace(/对比|比較|compare/gi, ',');
  const parts = replaced
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const stopwords = new Set(['compare', '对比', '比較']);
  const cleaned = parts.filter((p) => !stopwords.has(p.toLowerCase()));
  return [...new Set(cleaned)].slice(0, 4);
}

function resolveNamesByLike(candidates) {
  const names = [];
  for (const c of candidates) {
    const row = db
      .prepare(
        `SELECT name FROM insurance_products 
         WHERE name LIKE ? OR provider LIKE ? OR type LIKE ?
         ORDER BY id LIMIT 1`
      )
      .get(`%${c}%`, `%${c}%`, `%${c}%`);
    if (row && !names.includes(row.name)) names.push(row.name);
    if (names.length >= 4) break;
  }
  return names;
}

function findNamesByScanning(message) {
  try {
    const rows = db.prepare('SELECT name FROM insurance_products').all();
    const msg = String(message || '').toLowerCase();
    const found = [];
    for (const r of rows) {
      const name = String(r.name || '');
      if (!name) continue;
      if (msg.includes(name.toLowerCase())) {
        if (!found.includes(name)) found.push(name);
        if (found.length >= 4) break;
      }
    }
    return found;
  } catch {
    return [];
  }
}

function providersFromMessage(message) {
  const msg = String(message || '').toLowerCase();
  const providers = ['bupa', 'medibank', 'hcf', 'nib', 'ahm', 'allianz'];
  return providers.filter((p) => msg.includes(p));
}

function pickOneNamePerProvider(providerList) {
  const names = [];
  try {
    for (const p of providerList) {
      const row = db
        .prepare(
          `SELECT name FROM insurance_products 
           WHERE LOWER(provider) = ?
           ORDER BY id LIMIT 1`
        )
        .get(p);
      if (row && !names.includes(row.name)) names.push(row.name);
    }
  } catch (e) {
    // Ignore provider resolution errors
  }
  return names;
}

function fuzzyNamesFromMessage(message, max = 4) {
  const provs = providersFromMessage(message);
  let names = pickOneNamePerProvider(provs);
  if (names.length >= 2) return names.slice(0, max);
  try {
    const tokens = String(message || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t && t.length >= 3 && !['compare', 'and'].includes(t));
    const joined = tokens.slice(0, 5).join('%');
    if (joined) {
      const rows = db
        .prepare(
          `SELECT DISTINCT name FROM insurance_products 
           WHERE LOWER(name) LIKE '%' || ? || '%' 
              OR LOWER(provider) LIKE '%' || ? || '%' 
              OR LOWER(type) LIKE '%' || ? || '%' 
           LIMIT 6`
        )
        .all(joined, joined, joined);
      const fromLike = rows.map((r) => r.name).filter(Boolean);
      names = [...new Set([...names, ...fromLike])];
    }
  } catch (e) {
    // Ignore fuzzy name resolution errors
  }
  return names.slice(0, max);
}

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user.id;
    if (!message) {
      return res.status(400).json({ success: false, error: { message: 'Please provide a message.' } });
    }

    const currentSessionId = sessionId || uuidv4();
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'user', message);

    const candidates = extractNameCandidates(message);
    let resolvedNames = resolveNamesByLike(candidates);
    if (resolvedNames.length < 2) {
      resolvedNames = findNamesByScanning(message);
    }
    if (resolvedNames.length < 2) {
      resolvedNames = fuzzyNamesFromMessage(message);
    }

    let aiResponse = '';
    if (resolvedNames.length >= 2) {
      const data = await compareProductsByNameStandalone(resolvedNames);
      if (data?.error) {
        aiResponse = `Comparison error: ${data.error}. Please provide 2–4 clear product names, for example:\n- Bupa Basic Hospital\n- Medibank Comprehensive Extras`;
      } else {
        const jsonBlock = JSON.stringify(data, null, 2);
        const systemPrompt = 'You are a professional Australian health insurance comparison advisor. You\'ll be given structured comparison data (JSON).\n\nRewrite it into a clear, structured English side-by-side comparison including:\n1) Product list (name / type / monthly premium range / age range)\n2) Core coverage comparison (hospital, dental, optical, physio, annual limits, co-pays/excess, discounts)\n3) Key differences (at least 3 concise bullets)\n4) Audience fit guidance (by budget, coverage needs, age groups)\n5) Summary recommendation (1–2 clear picks with reasons)\n\nNotes:\n- If a field is "Unlimited" or missing, explain it naturally in English.\n- Do not invent information not present in the data.\n- Use headings and bullet points for readability.';
        const userPrompt = `Comparison data (JSON)\n${jsonBlock}`;
        const response = await compareLLM.invoke(`${systemPrompt}\n\n${userPrompt}`);
        aiResponse = response.content;
      }
    } else {
      let suggestions = [];
      try {
        suggestions = db
          .prepare('SELECT name FROM insurance_products ORDER BY id LIMIT 5')
          .all()
          .map((r) => r.name);
      } catch (e) {
        // Ignore database query errors
      }
      const suggestionText = suggestions.length
        ? `\nCandidate examples:\n- ${suggestions.join('\n- ')}`
        : '';
      aiResponse = `This is the insurance comparison section. Please provide 2–4 specific product names (or provider + product).${suggestionText}`;
    }

    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'assistant', aiResponse);

    res.json({ success: true, data: { message: aiResponse, sessionId: currentSessionId } });
  } catch (error) {
    next(error);
  }
});

export default router;

