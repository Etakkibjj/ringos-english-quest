# Ringo's English Quest 🎮⚽

A bilingual, mobile-first English speaking practice web app for an 11-year-old learner. Designed for **10 minutes a day over 365 days** and ready to publish as a static GitHub Pages site.

## What is included

- 52 weekly learning units and a final Day 365 speaking project.
- A daily lesson flow: warm-up, listening, vocabulary, speaking and a quick challenge.
- Gaming, football and everyday-life contexts, with age-appropriate language.
- Browser text-to-speech for English words and model sentences (`SpeechSynthesis`). If the device has no English voice, the learner can still read and repeat aloud.
- A speaking self-check: Ringo confirms that he said the prompt aloud. The app does **not** record or upload his voice.
- A short multiple-choice vocabulary check for every daily session.
- XP, levels, streaks, a 12-month quest map and monthly adult observation checkpoints.
- Local progress storage in the browser (`localStorage`). No user account, analytics, advertisements, remote database or audio recording.
- Progressive Web App support: manifest, icons, service worker and offline app shell after the first successful online load.

## Publish to GitHub Pages

1. Create a public GitHub repository, for example `ringos-english-quest`.
2. Upload **all files and folders from this directory** to the repository root. Keep the `icons` folder and the `.nojekyll` file.
3. In GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` (or your default branch) and `/ (root)`, then save.
5. Wait for GitHub Pages to publish. Open the URL GitHub provides, normally `https://YOUR-USER.github.io/ringos-english-quest/`.
6. On Android Chrome, open that URL, then use **Install app** or **Add to Home screen** from the browser menu. The exact wording can vary by Chrome version.
7. Open the installed app once while online so its service worker can cache the app shell. Then test it with airplane mode.

For a repository whose name is different, GitHub Pages will use that repository name in the URL. All manifest and service-worker paths are relative, so the app supports the normal project-site URL.

## Local testing

A service worker requires HTTPS or `localhost`. Do not test the PWA by double-clicking `index.html` with a `file://` URL. You can preview the interface from a local static server, or simply deploy to GitHub Pages and test over HTTPS.

## Daily use

Each mission is designed to take about ten minutes:

| Time | Step | Learner action |
|---|---|---|
| 1 minute | Warm-up | Recall a word or phrase from earlier lessons. |
| 2 minutes | Listen | Listen to the model sentence and notice the sounds. |
| 2 minutes | Learn | Review five useful words and one sentence pattern. |
| 3 minutes | Speak | Say the prompt aloud; repeat the model and personalize it. |
| 2 minutes | Challenge | Answer one quick vocabulary question. |

To finish a mission, the learner marks the speaking practice as done and answers the quick challenge correctly. Completing a mission awards 30 XP (25 mission XP + 5 speaking XP).

## Progress and privacy

All progress is stored in the browser on the device where the app is used. Clearing browser site data will remove that progress. The monthly checkpoints are a simple observation aid for a parent or teacher; they are not a formal exam or a CEFR certificate. The app does not assess pronunciation automatically, and the percentage bars show practice completed rather than language proficiency.

Text-to-speech uses the browser/device speech engine. No microphone permission is requested. No audio is recorded or stored.

## Educational target

The year is designed around the CEFR progression for young learners: a Pre-A1 starting point, strong A1 familiar-topic communication, and introductory A2-style tasks in the later units. The intended outcome for a learner starting near zero is **progress toward functional A1**, not a promise of full A2. Learners who already have a foundation may reach further in familiar topics. Ten minutes a day is a useful habit, but progress also depends on prior exposure, consistency, interaction with people and opportunities to use English outside the app.

See [`PLAN_ANUAL.md`](PLAN_ANUAL.md) for the full syllabus and checkpoint guide.
