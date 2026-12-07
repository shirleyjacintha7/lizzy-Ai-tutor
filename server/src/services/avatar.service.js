import { config } from '../config.js';
import { HttpError } from '../utils.js';

// The avatar runs on the client through a provider module (client/src/avatar/providers).
// This service tells the client which provider to use and is where a streaming provider's
// session or token request belongs, so API keys never reach the browser.
export const avatarConfig = () => ({
  provider: config.avatarProvider,
  name: 'Lizzy',
  capabilities: { tts: true, stt: true, lipSync: true, interrupt: true, captions: true, streaming: false },
});
export const createStreamingSession = () => { throw new HttpError(501, `Avatar provider "${config.avatarProvider}" has no streaming session. Implement it in avatar.service.js.`); };
