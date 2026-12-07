# MUFA English — iOS build guide

**Status (2026-12-07): the iOS project exists and is ready to finish on a Mac, but
no IPA has been built.** This Linux machine has no macOS/Xcode, no CocoaPods and
no Apple Developer account, so a signed iOS app cannot be produced here. Do not
claim an IPA exists until the steps below have actually been run on a Mac (or a
cloud Mac builder).

## What is already done

- `@capacitor/ios` 7.6.11 installed (matches `@capacitor/core` / `@capacitor/cli`
  7.6.11) and the `ios/` project created with the real `npx cap add ios`
  (Capacitor 7 template, not hand-written).
- Bundle ID `app.mufaenglish`, display name "MUFA English", version 1.0,
  minimum iOS 14.0, automatic signing (`CODE_SIGN_STYLE = Automatic`).
- The app loads the **live** backend `https://mufa-english.vercel.app`
  (`server.url` in `capacitor.config.ts` / `ios/App/App/capacitor.config.json`),
  so accounts, progress, XP, streaks, certificates, groups and Live Sessions
  keep working exactly as on the web. It is **not** a static copy.
- `Info.plist` includes camera, microphone and speech-recognition usage
  descriptions (needed for Live Call / pronunciation / Interview) and an
  `NSAppTransportSecurity` exception domain for `mufa-english.vercel.app`.
- Full AppIcon set generated from `public/icon-512.png` (18 sizes, 20pt–1024pt,
  iPhone + iPad + App Store marketing icon). Note: the source is 512px, so the
  1024px icon is an upscale, flattened onto the teal theme colour `#0f766e`.
  If a higher-resolution master logo ever exists, replace
  `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` and
  regenerate the set from it.
- `npm run build` (Next.js) still passes; the `android/` project was not touched.
- `npx cap sync ios` runs cleanly on this machine (it skips `pod install` and
  the `xcodebuild` clean step here because CocoaPods/Xcode are absent — that is
  expected, not an error).

### Still to do on the Mac (cosmetic, optional)

- The launch-screen splash images are still the default Capacitor ones
  (`Assets.xcassets/Splash.imageset`). Replace them with MUFA-branded artwork
  before submitting to the App Store if you want a polished first impression.

## What you still need

1. **Apple Developer account — $99/year.** Enrol at
   <https://developer.apple.com/programs/> with the Apple ID that will own the
   app. Without it you can only run the app on your own device from Xcode for
   testing (free "personal team" signing, 7-day provisioning, no TestFlight or
   App Store). TestFlight and the App Store both require the paid account.
2. **A Mac with Xcode** (free from the Mac App Store), **or** a cloud Mac
   builder (see below). Xcode also installs the command-line tools and the iOS
   SDK. CocoaPods is installed with `sudo gem install cocoapods`.
3. **Certificates / provisioning:** with Automatic Signing (already configured)
   Xcode creates these for you once you pick your team — you do not need to
   create them manually.

## Finish on a Mac — step by step

```bash
git pull            # or copy this folder to the Mac
cd mufa-english-standalone
npm install
npx cap sync ios    # copies the latest web assets into ios/App/App/public
cd ios/App
pod install         # installs the Capacitor pods; creates Pods/ and completes
                    # App.xcworkspace (contents.xcworkspacedata is generated
                    # here — it does not exist yet, that is normal)
```

Then:

1. Open **`ios/App/App.xcworkspace`** in Xcode — never the `.xcodeproj` file
   (the `.xcodeproj` alone will not see the Pods).
2. Xcode → Settings → Accounts → sign in with the Apple ID enrolled in the
   Apple Developer Program.
3. Select the **App** target → Signing & Capabilities → check
   "Automatically manage signing" → pick your Team. Bundle Identifier must
   stay `app.mufaenglish`.
4. Plug in an iPhone (or pick a simulator) and press Run (⌘R) to test.
   First launch asks for camera/microphone permission — the prompts use the
   descriptions already in `Info.plist`.
5. **TestFlight:** Product → Archive → in the Organizer, Distribute App →
   App Store Connect → TestFlight. Add testers in App Store Connect.
6. **App Store:** in App Store Connect create the app record (name
   "MUFA English", bundle ID `app.mufaenglish`), fill in the listing,
   screenshots, and a **privacy policy URL** (required — the app has user
   accounts), then submit the archived build for review. Apple reviews
   account-based apps carefully: make sure sign-in works with a demo account
   if you provide one, and that the app's account-deletion option is reachable
   (App Store rule 5.1.1(v)).

After any web change, repeat `npm run build && npx cap sync ios` on the Mac
before archiving; the native project itself rarely needs changes.

## Cloud-builder alternative (no Mac of your own)

- **Codemagic** (<https://codemagic.io>) — purpose-built for Capacitor/Cordova
  iOS builds. Sign up, connect the GitHub repo, pick the iOS workflow, add your
  Apple Developer credentials (App Store Connect API key) in Codemagic, and it
  builds and uploads the IPA to TestFlight/App Store. Rough cost: a free tier
  with a limited number of build minutes per month exists (check current
  pricing — it changes); paid plans are roughly $30–60/month for regular use.
- **GitHub Actions with a macOS runner** — a workflow can run `pod install`
  and `xcodebuild archive` on GitHub's Mac runners; costs GitHub Actions
  minutes (macOS minutes are billed at a higher rate than Linux; check the
  current rate). Still needs the Apple Developer account and signing
  certificates stored as repository secrets.
- **Bitrise / Appcircle** — similar managed CI services for iOS builds.

Whichever route you take, the Apple Developer account ($99/yr) is still
required — there is no way to publish to the App Store or TestFlight without it.

## Use it on iPhone today — no build needed (interim path)

Until the App Store build exists, anyone can install MUFA English on iPhone
or iPad right now as a home-screen web app:

1. On the iPhone/iPad, open Safari and go to
   **<https://mufa-english.vercel.app>**
2. Tap **Share** (the square with an arrow) → **Add to Home Screen** →
   **Add**.
3. Open "MUFA English" from the home screen and sign in — it is the full app
   (same account, progress, XP, certificates, Live Talk, groups) with the
   MUFA icon.

Limitations of this interim install: it is not in the App Store, it cannot send
push notifications, and Safari may clear its local data if the phone is low on
storage (account data itself is stored server-side, so signing back in restores
everything).

## Project layout

```
ios/
  App/
    App.xcodeproj/project.pbxproj   # Xcode project (bundle ID app.mufaenglish)
    App.xcworkspace/                # open THIS in Xcode (after pod install)
    App/
      AppDelegate.swift
      Info.plist                    # display name, permissions, ATS
      Assets.xcassets/              # AppIcon (18 sizes) + Splash
      Base.lproj/                   # LaunchScreen + Main storyboards
      capacitor.config.json         # generated; points at the live site
    Podfile                         # Capacitor pods (run pod install on a Mac)
  capacitor-cordova-ios-plugins/    # generated Cordova plugin stubs
```

Key files: `capacitor.config.ts` (root), `ios/App/Podfile`,
`ios/App/App/Info.plist`.
