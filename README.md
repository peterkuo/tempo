# webTempo

[Open webTempo](https://peterkuo.github.io/webTempo/) · [Standalone HTML](https://peterkuo.github.io/webTempo/offline.html) · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

A pocket metronome for iPhone, iPad, Android phones and tablets, and desktop browsers. On phones and tablets the case fills the available screen, with controls clear of the camera cutout and home indicator. The starting tempo is 120 BPM with four beats per bar. Press **Start** to play. The first click waits briefly for the display to be ready. Subsequent clicks follow the audio clock, even if a screen update runs late.

## Practice

- Tap **−** or **+** to change the tempo by 1 BPM. Hold to move faster between 20 and 300 BPM.
- Press **Tap** in time with the music at least twice. The last six taps determine the tempo. Pause for over 3.1 seconds to start a new estimate.
- Press **Beat** to cycle through 1–9 beats per bar. The first beat sounds higher. Choose **1** for an even pulse.
- Tap the speaker to follow the moving bars in silence. Press **Stop** to finish. The globe changes the language. Open **?** for help without losing the beat.
- To fine-tune the flashing bars, start playback with sound and open **? → Beat display timing**. If the light flashes early, move the slider right. If it flashes late, move it left. Tap **↺ 0 ms** to reset. This changes only the display timing.
- Use the arrow keys for tempo and **T** to tap. With focus on the page, **Space** starts or stops playback. Focused controls retain their normal keyboard behavior.

**Keep the app visible.** Hiding the page stops playback. Locking the screen or switching apps can interrupt sound. The app requests a screen wake lock while playing when supported. Check media volume and mute settings. If audio is unavailable, follow the visual beat and tap the speaker to retry. Output latency depends on your device and headphones.

## Home screen and offline use

Open [webTempo](https://peterkuo.github.io/webTempo/) on your device.

- **iPhone and iPad** — In Safari, tap Share → Add to Home Screen → Add.
- **Android phones and tablets** — In Chrome, open ⋮ and select Install or Add to Home screen. Follow the prompts.

Launch once online and let the files finish caching. Browser storage can be cleared by the device.

For an independent copy, focus the webpage and press **Ctrl+S** or **⌘S**, or choose **? → Download offline HTML**. Open the downloaded `webTempo.html` in a browser with JavaScript enabled. All code, translations and the license are embedded. Download again for updates. Mobile file viewers may disable scripts.

## Preferences and privacy

Tempo, beats per bar, mute, display timing and manual language choices stay in local storage where available. Playback never starts automatically. No account or microphone is required. The download contains no personal settings.

The online site uses [GoatCounter](https://www.goatcounter.com/help/privacy) for page views under the fixed path `/webTempo/`. Public language links can include the language code. Other query strings, button presses, tempo and beat settings are excluded. Local previews, offline launches and the standalone file skip analytics. A Google Search Console verification tag is included in the website only.

Choose from 18 languages. Automatic uses the primary browser language and falls back to English if unsupported. A link such as [Traditional Chinese](https://peterkuo.github.io/webTempo/?lang=zh-TW) overrides a saved preference for that visit.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. From the repository root, run

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 42571
```

Open [the local preview](http://127.0.0.1:42571/) on the computer running the server. Run `node tools/icons.mjs` when changing the icon artwork. Regenerate and commit `offline.html` after changes to the app, translations, styles, license or version. Pass a fresh port to preview changes without an older service worker cache.

GitHub Pages serves the root of `main` in [peterkuo/webTempo](https://github.com/peterkuo/webTempo). Keep the [sitemap](https://peterkuo.github.io/webTempo/sitemap.xml) and language links in sync. For an authorized release, commit changes on `main` and run `node tools/publish.mjs`. The script derives the next version from the remote, rebuilds the HTML, tests, pushes and verifies the commit. Verify the Pages deployment, displayed version and downloaded copy separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne · [MIT License](LICENSE) · [Sources and rights](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
