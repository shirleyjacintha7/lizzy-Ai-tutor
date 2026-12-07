// Avatar/voice providers share one interface so the tutor UI never depends on a vendor.
//   { name, supportsTTS, supportsSTT, voices(), speak(text, opts), pause(), resume(), stop(), listen(opts) -> stop }
// To add a streaming avatar (HeyGen, D-ID, Tavus...), create a provider module, request its session token from the
// server (server/src/services/avatar.service.js) and register it below.
import { createBrowserProvider } from './browserProvider';
const registry = { browser: createBrowserProvider };
export const getProvider = (name = 'browser') => (registry[name] || registry.browser)();
