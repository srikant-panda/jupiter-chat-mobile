# Jupiter Chat Mobile (React Native / Expo)

Native React Native Android client for **Jupiter AI** powered by Expo SDK 58, with real-time Server-Sent Events (SSE) streaming, haptic feedback, native sheets & drawers, and interactive Mermaid diagram cards.

## Features
- **100% Native UI** built with React Native (`SafeAreaView`, `FlatList`, `Modal`, `Pressable`, Lucide icons, `expo-haptics`).
- **Incremental SSE Streaming** via `XMLHttpRequest.onprogress` with AbortController stop control.
- **Mermaid Diagram Cards** rendered cleanly inside `react-native-webview` with strict security & dark/light theme matching plus source code inspection.
- **Authentication & Google OAuth** using `expo-web-browser` + `expo-linking` deep link `jupiterchat://` + `x-refresh-token` session renewal.
- **Personalization, Themes & Shared Links** synced with the Jupiter backend (`Dark`, `Midnight`, `Aurora`, `Light`, custom accent colors, avatar uploads via `expo-image-picker`, JSON history export via `expo-sharing`).
- **Configurable API Server URL** directly inside **Settings -> Server Connection** for instant local LAN or production testing.

## Configuration

Copy `.env.example` to `.env.local` and adjust endpoints:

```bash
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api
EXPO_PUBLIC_SHARE_URL=https://jupiter-chat-frontend.vercel.app
```

> `10.0.2.2` points to your host machine `localhost` from an Android Emulator. For a physical device over Wi-Fi, set your machine's LAN IP or configure it in-app under **Settings -> Backend API URL**.

## Running & Building Android APK

```bash
# Install dependencies
npm install

# Start Metro dev server
npm start

# Generate native android/ project
npm run prebuild:android

# Build debug APK
npm run apk:debug
```
