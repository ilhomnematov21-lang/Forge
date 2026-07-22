// Global test setup, loaded once before every test file (see jest.config.js).
// jest-expo's own preset already mocks core RN/Expo native modules; this file
// is for project-specific globals that individual tests would otherwise have
// to repeat (e.g. env vars read at module-load time by lib/supabase.ts).
process.env.EXPO_PUBLIC_SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://test.supabase.co";
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "test-anon-key";
