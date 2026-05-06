import axios from 'axios';

// EXPO_PUBLIC_ prefix required for Expo to expose the var to the app bundle
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptors are registered in SessionProvider (mobile/src/context/AuthContext.tsx)
