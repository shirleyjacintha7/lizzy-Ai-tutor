import 'dotenv/config';
const prod = process.env.NODE_ENV === 'production';
export const config = {
  prod,
  port: Number(process.env.PORT) || 5000,
  mongo: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai-tutor',
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  aiProvider: (process.env.AI_PROVIDER || 'anthropic').toLowerCase(), // anthropic | gemini | groq
  aiKey: process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY,
  aiModel: process.env.AI_MODEL || ({ gemini: 'gemini-2.5-flash', groq: 'llama-3.3-70b-versatile' }[(process.env.AI_PROVIDER || '').toLowerCase()] || 'claude-sonnet-4-6'),
  aiBaseUrl: process.env.AI_BASE_URL || 'https://api.groq.com/openai/v1',
  smtp: { host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, user: process.env.SMTP_USER, pass: process.env.SMTP_PASS, from: process.env.SMTP_FROM || 'Lizzy <no-reply@localhost>' },
  requireVerify: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
  avatarProvider: process.env.AVATAR_PROVIDER || 'browser',
};
if (!config.jwtSecret) {
  if (prod) throw new Error('JWT_SECRET is required in production');
  config.jwtSecret = 'dev-only-secret-change-me';
  console.warn('[config] JWT_SECRET not set, using an insecure development secret.');
}