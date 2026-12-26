# Android installation checklist — Ringo's English Quest

## What this build provides

- A standalone installable PWA for Android Chrome and compatible browsers.
- Standard launcher icons and Android adaptive/maskable icons at 192×192 and 512×512.
- App manifest with a stable app id, app name, display mode, theme and background colors.
- Browser favicon and Apple touch icon.
- An in-app **INSTALL** button when the browser supports `beforeinstallprompt`.
- Service worker with a versioned offline app shell and cache cleanup on update.
- Offline access to the bundled lessons and progress stored locally on the device.

## Publish

1. Upload every file and folder from this project to the root of a GitHub repository. Do not upload only the ZIP itself.
2. Keep the `icons/` folder, `manifest.webmanifest`, `service-worker.js`, `.nojekyll`, and all JavaScript/CSS files.
3. Enable GitHub Pages from the `main` branch and `/ (root)`.
4. Open the published HTTPS URL on the Android phone in Chrome.
5. Visit the app once online and wait for it to finish loading.
6. Tap **INSTALL** if the app shows it, or Chrome menu ⋮ → **Install app**. Depending on the Chrome version, the fallback may be **Add to Home screen**.
7. Launch Ringo Quest from the new home-screen icon. Visit the app online once more to ensure the latest service worker is active.
8. Turn on airplane mode and confirm the app opens and the lessons still work.

## Important notes

- HTTPS is required for the service worker and PWA install experience. GitHub Pages provides HTTPS.
- The install prompt is browser-controlled. Some browsers delay or do not expose the in-page `beforeinstallprompt` event; the browser menu remains the fallback.
- The installed PWA is a real standalone Android home-screen app experience, but it is not an APK from Google Play. APK/AAB packaging requires a separate Android build and signing workflow.
- Progress is stored in the browser's local storage on that device. Clearing app/site storage removes it. There is no cloud sync in this version.
- Android speech synthesis may require an English voice to be installed in device settings.

## Troubleshooting

- **No install option:** confirm that the URL starts with `https://`, the manifest and icons load, and the repository was published from the correct branch/folder. Keep the app open for a while, then reload and check Chrome's menu.
- **Old icon or old layout:** uninstall the old shortcut/PWA, open the site online, reload, wait for the updated service worker, then install again. The cache name is `ringo-english-quest-v2`.
- **Blank page offline:** first open the site online and wait for all files to load. Offline use cannot work before the service worker has installed its cache.
- **Progress missing:** launch with the same browser/app profile used previously. Browser site-data cleanup or a different browser/device will not share the saved progress.
