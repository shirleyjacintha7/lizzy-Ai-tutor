import { config } from '../config.js';
import { HttpError } from '../utils.js';
import { extractJson } from '../jsonparse.js';

const TIMEOUT = 60000;
const fail = (r) => new HttpError(r.status === 429 ? 429 : 502, r.status === 429 ? 'The AI limit was reached. Wait a minute and try again.' : `The AI service returned an error (${r.status}). Check your API key and model name.`);
const post = (url, headers, body) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT) })
  .catch(() => { throw new HttpError(504, 'The AI service took too long to answer. Please try again.'); });

async function anthropic({ system, messages, maxTokens }) {
  const r = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': config.aiKey, 'anthropic-version': '2023-06-01' }, { model: config.aiModel, max_tokens: maxTokens, system, messages });
  if (!r.ok) throw fail(r);
  return (await r.json()).content.filter((b) => b.type === 'text').map((b) => b.text).join('');
}

async function gemini({ system, messages, maxTokens, asJson }) {
  const generationConfig = { maxOutputTokens: maxTokens };
  if (asJson) generationConfig.responseMimeType = 'application/json';
  if (config.aiModel.includes('2.5')) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  const r = await post(`https://generativelanguage.googleapis.com/v1beta/models/${config.aiModel}:generateContent`, { 'x-goog-api-key': config.aiKey },
    { systemInstruction: { parts: [{ text: system }] }, contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), generationConfig });
  if (!r.ok) throw fail(r);
  const d = await r.json();
  return (d.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
}

async function openaiCompatible({ system, messages, maxTokens, asJson }) { // Groq and other OpenAI-style APIs
  const body = { model: config.aiModel, max_tokens: maxTokens, messages: [{ role: 'system', content: system }, ...messages] };
  if (asJson) body.response_format = { type: 'json_object' };
  const r = await post(`${config.aiBaseUrl}/chat/completions`, { authorization: `Bearer ${config.aiKey}` }, body);
  if (!r.ok) throw fail(r);
  return (await r.json()).choices?.[0]?.message?.content || '';
}

export async function chat({ system, messages, maxTokens = 1200, asJson = false }) {
  if (!config.aiKey) throw new HttpError(503, 'The AI service is not configured. Add your AI key to server/.env and restart the server.', 'AI_OFF');
  const run = config.aiProvider === 'gemini' ? gemini : config.aiProvider === 'groq' ? openaiCompatible : anthropic;
  return run({ system, messages, maxTokens, asJson });
}

export async function json({ system, prompt, maxTokens = 4000 }) {
  const sys = `${system}\nRespond with ONLY valid JSON. No markdown fences, no commentary.`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const t = await chat({ system: sys, messages: [{ role: 'user', content: prompt }], maxTokens, asJson: true });
    const parsed = extractJson(t);
    if (parsed && typeof parsed === 'object') return parsed;
  }
  throw new HttpError(502, 'The AI returned malformed data. Please try again.');
}
