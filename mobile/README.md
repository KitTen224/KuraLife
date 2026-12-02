# KuraLife mobile app

Expo SDK 58 + React Native + TypeScript mobile client. It connects to the local Laravel API, lets users capture and review documents, choose suggested ToDos, manage tasks and recurring Bills, and configure notifications.

For a fresh clone, see the [root README](../README.md) for Docker startup, emulator/phone API URLs, mock document analysis, and test commands in Japanese, Vietnamese, English, Burmese, Nepali, Indonesian, and Khmer.

Local commands from this folder:

```powershell
npm ci
npm run typecheck
npm test
npx expo start --lan
```

Create `.env.local` from `.env.example` if needed. For an Android Emulator, set `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8080/api/v1`. For a physical Android device, use the development PC's LAN IP and follow the backend `APP_BIND_HOST` instructions in the root README. Do not commit `.env.local` or API keys.
