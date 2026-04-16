# Doodle App — Setup Guide

## Prerequisites
- Mac with Xcode 15+ installed
- iPhone with iOS 16+
- Node.js 18+
- An Apple Developer account (free account works for testing on your own device)

---

## Step 1 — Supabase schema

1. Open https://supabase.com/dashboard/project/cnsfzyqyvqwzwsmsqyqz
2. Go to **SQL Editor → New query**
3. Paste the contents of `supabase/schema.sql` and click **Run**
4. Go to **Database → Replication** and toggle on the `drawings` table under the `supabase_realtime` publication

---

## Step 2 — Install dependencies

```bash
cd /path/to/doodle-app
npm install
```

---

## Step 3 — Generate the iOS project

This app uses native modules so it cannot run in Expo Go — you need to generate the iOS project:

```bash
npx expo prebuild --platform ios
```

This creates the `ios/` folder. Only run this once (or after changing `app.json` native settings).

---

## Step 4 — Add App Group entitlement in Xcode

1. Open `ios/doodle-app.xcworkspace` in Xcode
2. Select the **doodle-app** target in the project navigator
3. Go to **Signing & Capabilities**
4. Click **+ Capability** → search for **App Groups**
5. Click **+** under App Groups and add: `group.com.doodleapp.shared`
6. Make sure your Team is set (use your personal Apple ID if needed)

---

## Step 5 — Add the Widget Extension

1. In Xcode, go to **File → New → Target**
2. Choose **Widget Extension** → click Next
3. Name it: `DoodleWidget`
4. Product Name: `DoodleWidget`, Bundle ID will auto-fill as `com.doodleapp.DoodleWidget`
5. **Uncheck** "Include Configuration App Intent"
6. Click Finish → when prompted "Activate DoodleWidget scheme?" click **Activate**
7. Delete the auto-generated Swift files in the `DoodleWidget` folder
8. Drag `ios-widget-src/DoodleWidget.swift` into the `DoodleWidget` Xcode group
   - Make sure **Target Membership** is set to `DoodleWidget` only (not the main app)
9. In the `DoodleWidget` target's **Signing & Capabilities**, add the same App Group: `group.com.doodleapp.shared`

---

## Step 6 — Add the Native Module (widget bridge)

1. In Xcode's project navigator, find the `doodle-app` group (main app source)
2. Drag both of these files into it:
   - `ios-widget-src/DoodleNativeModule.swift`
   - `ios-widget-src/DoodleNativeModule.m`
3. When prompted, set Target Membership to **doodle-app** (main app only, not widget)
4. If Xcode asks to create a bridging header, click **Create Bridging Header**
   - In the bridging header, add: `#import <React/RCTBridgeModule.h>`

---

## Step 7 — Build and run on your iPhone

1. Plug in your iPhone via USB
2. In Xcode, select your iPhone as the build target (top bar)
3. Press **Cmd + R** to build and run
4. Trust the developer certificate on your iPhone:
   - Settings → General → VPN & Device Management → your Apple ID → Trust

---

## Step 8 — Add the widget to your home screen

1. Long-press on your iPhone home screen
2. Tap **+** (top left)
3. Search for **Doodle**
4. Choose Small or Medium size → tap **Add Widget**

---

## Step 9 — Pair with your partner

1. One person opens the app and taps **Create a pair** — share the 6-letter code
2. The other person opens the app and taps **Enter a code** — types the code
3. You're connected — draw and tap Send!

---

## How it works

```
You draw → tap Send
  → image uploaded to Supabase Storage
  → drawing record inserted to DB
  → partner's app receives via Supabase Realtime
  → image downloaded and saved to App Group (shared container)
  → WidgetCenter.reloadAllTimelines() called
  → widget reads from App Group and shows the doodle
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Widget shows "Waiting for a doodle" even after receiving | Make sure both targets have the same App Group ID |
| Build fails with "module not found" | Run `npm install` then `npx expo prebuild --clean` |
| Realtime not working | Check Supabase Dashboard → Database → Replication, ensure `drawings` table is enabled |
| Can't see the app on device | Settings → General → VPN & Device Management → Trust |
