# منظومه یاران اهل‌بیت — Android wrapper

This project packages the two existing static websites as one offline Android app. The source websites remain unchanged; the wrapper copies their original HTML, CSS, JavaScript, fonts and data into Capacitor's local `www/` directory.

## Decisions locked in

- Minimum Android version: API 24 (Android 7.0).
- Orientation: portrait and landscape (sensor-based; do not lock orientation).
- One app with two independent libraries.
- All book assets bundled locally; no runtime website/CDN dependency.
- Existing library UI/UX is not redesigned.

## Required local folder layout

Clone the two original repositories as sibling folders:

```text
workspace/
├── emam-kazim/                    # this repository
│   └── android-wrapper/
└── emam-bagher-emam-sadegh/       # second source repository
```

The first website source is the root of this repository. The second website is discovered at `../emam-bagher-emam-sadegh` relative to the wrapper directory. If it is elsewhere, set `SECOND_SITE_DIR` to its absolute path.

## Prepare and add Android

From `emam-kazim/android-wrapper`:

```bash
npm install
npm run prepare:web
npx cap add android
```

After Android is generated, verify `android/variables.gradle` contains:

```gradle
minSdkVersion = 24
```

Keep the activity orientation unrestricted (normally `unspecified` in the generated Android manifest) so both portrait and landscape remain available. Do not set a fixed orientation.

Then run:

```bash
npx cap sync android
npx cap open android
```

Build and test on API 24 and a current Android device. The final AAB/APK must be produced only after offline and visual-regression tests pass.

## Offline and fidelity acceptance checklist

- [ ] Airplane mode: both libraries open from a cold start.
- [ ] All CSS, JS, book data, fonts and icons load from the local bundle.
- [ ] 3D stages, touch rotation and pinch zoom work in portrait and landscape.
- [ ] Dossiers, previous/next navigation, search, book text and footnotes work.
- [ ] Persian typography, RTL layout and responsive spacing match the web originals.
- [ ] Android Back closes an open dossier/search layer before leaving a library.
- [ ] No required request is made to GitHub Pages, a CDN or another remote host.
- [ ] Compare screenshots against the original sites before release.

## Important implementation note

The web preparation script intentionally copies only the known site payload folders and entry files. It does not modify either original website. Any future new local asset directory added to either website must be added to the copy list and verified in the offline test.

The app selector source lives in `app-shell/index.html`; generated web assets are written to `www/`.\n\nThe Android project is generated locally by Capacitor and is not committed in this bootstrap change yet. After generation and device testing, commit the native Android project and its Gradle wrapper files.
