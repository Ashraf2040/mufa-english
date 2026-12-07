import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.mufaenglish',
  appName: 'MUFA English',
  // The app loads the LIVE deployed PWA; webDir is only a local fallback
  // (public/ holds the manifest + icons). Do not point this at a static copy.
  webDir: 'public',
  server: {
    url: 'https://mufa-english.vercel.app',
    cleartext: false,
  },
};

export default config;
