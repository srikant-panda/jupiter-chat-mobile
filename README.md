# Jupiter Chat Mobile (React Native / Expo)

Native React Native Android (and Expo) client for **Jupiter AI**, powered by **Expo SDK 58** and **React Native 0.88**, featuring incremental SSE streaming, live reasoning blocks, web search toggling, interactive Mermaid diagram cards, Google OAuth deep linking, shared links, and an in-app server connection switcher.

## Features

- **100% Native UI**: Built with React Native (`SafeAreaView`, `FlatList`, `Modal`, `Pressable`, `lucide-react-native`, `expo-haptics`).
- **Incremental SSE Streaming**: Streams responses via `XMLHttpRequest.onprogress` with `AbortController` stop-generation support and `401` token refresh retry.
- **Live Reasoning & Provider Failover**: Collapsible reasoning block that streams live thinking tokens and resets cleanly if the backend fails over between providers.
- **Web Search Toggle**: Enable or disable server-side web search per message directly from the composer.
- **Interactive Mermaid Diagram Cards (`MermaidCard`)**: Renders Mermaid diagrams inside `react-native-webview` with automatic light/dark theme matching, flowchart direction toggle (`TD`/`LR`), fullscreen modal, and source code inspection/copy.
- **Markdown & Code Blocks**: Custom `MarkdownRenderer` and `CodeBlockCard` with one-tap copy (`expo-clipboard`).
- **Authentication & Google OAuth**: Email/password auth plus Google Sign-In via `expo-web-browser` + `expo-linking` (`jupiterchat://` scheme), PKCE/code exchange, and `x-refresh-token` rotation stored in `AsyncStorage`.
- **Multi-Provider Model Picker (`ModelSheet`)**: Dynamically loads active models from `/api/models` (including `Jupiter Auto` multi-provider failover).
- **Temporary Chats & Shared Links**: In-memory temporary chat mode and full share snapshot management (create, copy, and revoke read-only links via `EXPO_PUBLIC_SHARE_URL`).
- **Profiles, Avatars & History Export**: Edit display name and personalization instructions, upload avatars via `expo-image-picker`, delete your account, or export chat history as JSON via `expo-sharing`.
- **Themes & Customization**: `Dark` (OLED), `Midnight`, `Aurora`, and `Light` themes (plus `system`), 5 accent colors (`Blue`, `Cyan`, `Violet`, `Amber`, `Rose`), 4 font sizes (`14`–`20`), haptic feedback toggle, and stream animation toggle.
- **Swipe Drawer & Skeletons**: Edge swipe gesture drawer navigation (`swipeGuard.js`) and animated loading skeletons (`ChatSkeleton`).
- **In-App Server Connection**: Override the backend API URL at runtime under **Settings -> Server Connection** (`Backend API URL`) without rebuilding the APK.

## Tech Stack

- **Expo SDK 58** (`~58.1.0`)
- **React 19.3** & **React Native 0.88.1**
- **React Native WebView** (`14.0.1`)
- **Lucide React Native** (`^1.84.0`)
- **Expo Modules**: `expo-web-browser`, `expo-linking`, `expo-haptics`, `expo-image-picker`, `expo-clipboard`, `expo-file-system`, `expo-sharing`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`, `expo-build-properties`
- **Storage**: `@react-native-async-storage/async-storage`

## Project Structure

```text
jupiter-chat-mobile/
├── assets/                     # App icons and splash assets
├── src/
│   ├── api/
│   │   └── client.js           # REST + XHR SSE client, token refresh, share & server URL helpers
│   ├── components/
│   │   ├── chat/               # Composer, MessageItem, MarkdownRenderer, MermaidCard, CodeBlockCard, ChatSkeleton, EmptyState
│   │   ├── common/             # Avatar, BrandGlyph
│   │   ├── layout/             # MobileHeader, MobileDrawer
│   │   ├── modals/             # AuthSheet, ModelSheet, ShareModal, ActionSheets
│   │   └── settings/           # SettingsModal (profile, theme, shares, export, server URL)
│   ├── context/                # AuthContext, ChatContext, ThemeContext
│   ├── screens/
│   │   └── ChatScreen.jsx      # Main chat screen & swipe gesture container
│   ├── theme/
│   │   └── tokens.js           # Themes, accents, and font size tokens
│   └── utils/
│       ├── mermaidHelper.js    # Mermaid WebView HTML & theme prep
│       └── swipeGuard.js       # Drawer swipe conflict guard
├── .env.example
├── App.js
├── app.json                    # Expo config (scheme: jupiterchat, package: com.jupiter.chat)
├── babel.config.js
├── eas.json                    # EAS Build profiles (development, preview, production)
├── index.js
└── package.json
```

## Configuration

Copy `.env.example` to `.env.local` and adjust endpoints:

```bash
cp .env.example .env.local
```

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api
EXPO_PUBLIC_SHARE_URL=https://jupiter-chat-frontend.vercel.app
```

- `EXPO_PUBLIC_API_URL`: Backend API base URL. `10.0.2.2` maps to your host machine's `localhost` from an Android Emulator. For a physical device over Wi-Fi, use your machine's LAN IP (`http://<LAN-IP>:3000/api`) or configure it inside **Settings -> Server Connection**.
- `EXPO_PUBLIC_SHARE_URL`: Public web frontend origin used when generating `/share/:token` links.

> Note: `eas.json` (`preview` and `production` profiles) and the GitHub Actions workflow (`.github/workflows/build-apk.yml`) also supply default `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SHARE_URL` values for release/CI builds.

## Backend Requirements

- For local development against a physical device or emulator, enable `LOCAL_TEST=true` on the backend so LAN/localhost origins (including Metro port `8081`) are accepted by CORS.
- The backend must expose `Authorization` and `x-refresh-token` headers (`exposedHeaders: ["Authorization", "x-refresh-token"]`) for native session renewal.
- `app.json` configures `usesCleartextTraffic: true` via `expo-build-properties` so local `http://` backend URLs work during development.
- For Google OAuth, ensure the backend has valid `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URL` configured, and handles redirecting back to the `jupiterchat://` deep link scheme.

## Running & Building

### Install & Start Metro

```bash
npm install
npm start
```

Other Expo run commands:

```bash
npm run android
npm run ios
npm run web
```

### Local Android APK Build

```bash
# Generate native android/ project
npm run prebuild:android

# Build debug APK
npm run apk:debug

# Build release APK
npm run apk:release
```

### EAS Build

`eas.json` defines `development`, `preview` (internal APK), and `production` (APK with `autoIncrement: true`) profiles:

```bash
npx eas build --platform android --profile preview
```

## License

No license file is currently included in the repository. Add a `LICENSE` file if you intend to distribute the app publicly.
