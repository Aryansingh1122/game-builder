# Game Builder (free Android APK + AAB with AdMob)

Turn a game made in Google AI Studio into an Android app with AdMob ads. No Android Studio, no PC setup: GitHub builds it for free.

## Steps
1. **Use this template** > Create a new repository (Private).
2. Upload the ZIP from AI Studio (Code > Export > Download as .zip) into the `game` folder. No need to extract it.
3. Edit `app.json`: app name, package id (`com.yourname.gamename`, never change it later), version.
4. Edit `admob.json`: your AdMob **App ID**, **Banner ID**, **Rewarded ID** (Interstitial optional). Keep `"testAds": true` while testing.
5. Optional: upload your own `icon.png` (1024x1024).
6. Settings > Secrets and variables > Actions > New repository secret: `KEY_PASSWORD` = any strong password (write it down).
7. Actions > **Build App** > Run workflow. After about 10 minutes download:
   - `app-release-apk` for your phone
   - `app-release-aab` for Google Play
   - `keystore-backup` (first build only): save it in Google Drive.

## Update the app
Change the game files, increase `versionCode` in `app.json` (1 > 2 > 3...), run **Build App** again.

## Ads go live
When the app is on Google Play and linked in AdMob, set `"testAds": false` and build a new version.
Never click your own real ads.
