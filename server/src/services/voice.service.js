// Voice runs in the browser (Web Speech API) so audio is generated from the tutor's real replies.
// Keep server-side TTS or STT (for example a cloud speech API) here and expose it through /api/avatar if you need it.
export const voiceDefaults = { lang: 'en-IN', rate: 1, languages: [['en-IN', 'English (India)'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['ta-IN', 'Tamil']] };
