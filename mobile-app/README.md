# 📱 Upwork Email Tracker — React Native App

A production-ready React Native (Expo) mobile app that connects to your existing Node.js/Express backend. Features real-time push notifications for new Upwork emails, offline caching, biometric auth, and swipe-to-manage email actions.

---

## ✨ Features

- 🔐 **JWT Auth** stored in SecureStore (Face ID / Touch ID login)
- 📧 **Email inbox** with infinite scroll, filters, and pull-to-refresh
- 🔍 **Search** with 400ms debounce
- 👆 **Swipe actions** — mark read/delete
- 📖 **HTML email renderer** with attachment download
- 📤 **Send/reply emails** via SMTP
- 🏷️ **Tags** management
- 📊 **Stats screen** with category breakdown
- 🔔 **Push notifications** via Expo Notifications + FCM
- 🔄 **Background sync** every 15 minutes (Expo BackgroundFetch)
- 🌐 **Real-time updates** via Socket.IO
- 📴 **Offline caching** via TanStack Query (24h gcTime)
- 🌙 **Dark mode** throughout

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Expo CLI: `npm install -g expo-cli`
- EAS CLI: `npm install -g eas-cli`
- Your backend running on `http://localhost:5000`

### 1. Install dependencies

```bash
cd mobile-app
npm install
```
npx expo prebuild --platform android --clean
npx expo start -c --go --lan

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your backend URL + Firebase config
```

### 3. Run the app

```bash
npx expo start
# Scan QR with Expo Go (iOS/Android)
# Press 'i' for iOS simulator, 'a' for Android emulator
```

---

## 📱 Development Build (Required for Push Notifications)

Expo Go doesn't support push notifications in production. You need a **development build**:

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Create development build
eas build --profile development --platform ios
# or
eas build --profile development --platform android
```

---

## 🔔 Push Notifications Setup

### Android (FCM)

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create a project (or use existing `upwork-email-fe778`)
3. Add Android app with package `com.yourcompany.upworktracker`
4. Download `google-services.json` → place in `mobile-app/` root
5. Get your Server Key from Firebase → Project Settings → Cloud Messaging

### iOS (APNs)

1. Apple Developer account required
2. Create App ID with Push Notifications capability
3. Create APNs key in Certificates, Identifiers & Profiles
4. Upload APNs key to Firebase Console → Cloud Messaging → iOS app

### Environment Variables

```bash
EXPO_PUBLIC_API_URL=https://your-backend.com/api
EXPO_PUBLIC_WS_URL=https://your-backend.com
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_FIREBASE_VAPID_KEY=...  # Web VAPID key
```

---

## 🏗️ Production Builds

### APK (Android)

```bash
eas build --profile production --platform android
```

### IPA (iOS)

```bash
eas build --profile production --platform ios
```

### Both platforms

```bash
eas build --profile production --platform all
```

---

## 📤 App Store Submission

```bash
# Configure eas.json with your credentials first
eas submit --platform ios
eas submit --platform android
```

---

## 📁 Project Structure

```
mobile-app/
├── App.tsx                     # Root: providers + navigation
├── src/
│   ├── constants/index.ts      # Colors, API URL, email types
│   ├── navigation/index.tsx    # React Navigation (Stack + Tabs)
│   ├── hooks/
│   │   ├── useAuth.tsx         # Auth context + JWT management
│   │   ├── useEmails.ts        # TanStack Query email hooks
│   │   ├── useAccounts.ts      # IMAP account hooks
│   │   └── useNotifications.ts # Socket.IO + push setup
│   ├── services/
│   │   ├── api.ts              # Axios + auto-refresh interceptor
│   │   ├── auth.ts             # SecureStore + biometrics
│   │   ├── notifications.ts    # Expo Notifications
│   │   ├── socket.ts           # Socket.IO client
│   │   └── backgroundSync.ts   # Expo BackgroundFetch task
│   ├── screens/
│   │   ├── Auth/               # Login + Register
│   │   ├── EmailList/          # Inbox with filters
│   │   ├── EmailDetail/        # Email viewer + send + manual
│   │   ├── AccountSettings/    # IMAP account management
│   │   └── Dashboard/          # Stats + Profile
│   └── components/
│       ├── common/             # Header, Loading, EmptyState
│       └── emails/             # EmailRow (swipeable)
```

---

## 🔐 Security Notes

- JWT access tokens stored in **Expo SecureStore** (encrypted keychain)
- Passwords never stored locally
- Auto token refresh on 401 responses
- Biometric authentication optional
- HTTPS enforced for production builds

---

## 🐛 Troubleshooting

**Push notifications not working?**
- Must use development/production build, not Expo Go
- Check `google-services.json` is in project root
- Verify Firebase FCM is enabled in your project
- iOS: Must run on physical device

**Socket.IO not connecting?**
- Check `EXPO_PUBLIC_WS_URL` points to your backend
- Ensure backend CORS allows your device's IP
- Try `http://YOUR_LOCAL_IP:5000` instead of `localhost`

**Background sync not running?**
- iOS limits background fetch to minimum 15 minutes
- Android may kill background tasks with battery optimization
- Test using `npx expo run:android` with USB debugging

---

## 📦 Key Dependencies

| Package | Version | Purpose |
|---|---|---|
| expo | ~53.0.0 | Runtime |
| react-native | 0.78.0 | Framework |
| @react-navigation/native | ^6.x | Navigation |
| @tanstack/react-query | ^5.x | Data fetching/caching |
| expo-notifications | ~0.29.0 | Push notifications |
| expo-secure-store | ~14.0.0 | JWT storage |
| expo-background-fetch | ~13.0.0 | Background sync |
| expo-local-authentication | ~15.0.0 | Biometric auth |
| react-native-render-html | ^6.3.4 | HTML email rendering |
| socket.io-client | ^4.8.3 | Real-time updates |
| nativewind | ^4.1.0 | Tailwind CSS |

---

## 📄 License

MIT
