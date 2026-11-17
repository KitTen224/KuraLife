# KuraLife Mobile — Stage 5

Expo SDK 58 + React Native + TypeScript foundation for Android. The backend remains managed by `backend/compose.yaml`; mobile runs on the host, emulator or device.

## Start

```powershell
cd C:\Sites\kuralife\mobile
npm install
npm run typecheck
npm test
npx expo start
```

For Expo Go on a physical Android phone, `.env.local` currently points to `http://10.108.1.127:8080/api/v1`. The phone and development PC must be on the same private Wi-Fi. If the PC's Wi-Fi address changes, update `.env.local` and `backend/.env` `APP_BIND_HOST` together. The Android Emulator alternative is `http://10.0.2.2:8080/api/v1`. The default request timeout is 30 seconds to accommodate the current Windows bind-mounted local server; it can be changed with non-secret `EXPO_PUBLIC_API_TIMEOUT_MS`. Access tokens are stored only in `expo-secure-store`; credentials and tokens are not stored in environment variables or logs.

For UI and document-flow testing without Gemini quota, set `EXPO_PUBLIC_DOCUMENT_AI_MODE=mock` in the local mobile environment and reload Expo. Mock document mode opens the separate `MockAiReview` screen after capture, never uploads pages and never calls the AI backend. Bills plan/history actions still use the authenticated Laravel API in mock mode. Select `success`, `single_action`, `empty`, or `failure` with `EXPO_PUBLIC_DOCUMENT_AI_MOCK_SCENARIO`. Leave the variable unset or set it to `real` for the backend/Gemini document flow.

Start the backend and Expo LAN mode:

```powershell
cd C:\Sites\kuralife\backend
docker compose up -d
cd ..\mobile
npx expo start --lan
```

Open the QR code with Expo Go. Android Studio and `adb` are not required for this Wi-Fi path. Do not use `localhost` or `127.0.0.1` in the phone's API URL.

## Implemented scope

- Register, login, session restore, logout and 401 recovery.
- Secure token storage with Expo SecureStore.
- Home/Dashboard with real ToDo and Payment API data, including per-record Payment edit/delete.
- ToDo list, filters, manual ToDo creation and completion.
- Profile read/update and logout.
- Loading, empty, validation, network and retry states.
- Camera permission and multi-page document capture up to 10 pages.
- In-memory page review with preview, reorder, retake and delete.
- Separate explanation-language selection and local Mock AI processing.
- Mock AI result with explicit candidate selection/editing and ToDo save only after user confirmation.
- Bills with backend-backed recurring plans, monthly checks and payment history.
- Notification, real AI, external upload, image retention and account deletion remain deferred.

Stage 5 privacy boundary: captured image URIs and mock results remain in app memory for the current session. No image is uploaded to Laravel or an external AI provider. The app does not perform OCR, blur/glare detection, PII detection, redaction or real consent processing.

## Verification

```powershell
npm run typecheck
npm test
npx expo export --platform android
```

The Android emulator/device smoke test requires an Android runtime and is recorded separately in the Stage 5 handoff. Typecheck, Jest and Android export do not prove camera permission or physical-device capture behavior.
