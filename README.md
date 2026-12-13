# Fretboard Fifteen · Version 2

A guided daily guitar workout for standard tuning. Open [Fretboard Fifteen](https://seanjanssen.github.io/fretboard-fifteen/) after deployment. On iPhone, open the site in Safari and choose Share → Add to Home Screen. The app uses local storage and needs no login. Loading the site requires a connection.

## Practice

Choose **Start practice**. The high E string is at the top, low E at the bottom. Fret 0 is the open string. The neck scrolls sideways and centers each target automatically.

1. **Warm-up, 3 minutes.** Name the open strings, then play and say the highlighted notes. Tap any position to check it. Targets change every 15 seconds.
2. **Note quiz, 8 minutes.** Pick one of six answers. Sharps and flats for the same pitch count together. A miss increases the selection weight to 5×, and a correct answer taking over five seconds sets it to 3×. Quick correct answers reduce that weight toward 1×. The last five positions stay out of rotation.
3. **Apply and review, 4 minutes.** Play a riff on the suggested root and find it elsewhere on the neck. Tap to check the pitch. Prompts change every 30 seconds and prioritize quiz misses. Playing is self-guided. Only the multiple-choice quiz is scored.

Pause stops both the workout and response clocks. Time in the background counts unless paused. Next stage and Finish allow shorter sessions, which still count toward the streak. Closing the page ends the active workout. Answers already recorded are retained, but only finished sessions appear in history.

## Progress and backups

Start with naturals on low E and A. Levels 2–5 add D, G, B and high E in order. Level 6 adds accidentals. Advance with at least 85% on 10 or more questions in each of three consecutive sessions at the same level. A mastered pitch has at least 90% lifetime accuracy over 10 or more attempts. Expand **Notes, positions & levels** for the breakdown.

Progress lives in this browser's localStorage under `fretboard15_v2`. On first use, Version 2 copies sessions and note totals from `fretboard15_v1`, leaving the original intact. Older records lack position, speed and level data, so those metrics start fresh. Legacy note totals contribute to mastery.

Use **Export backup** to save JSON to Files before clearing data, changing browsers, or moving to a Home Screen installation. Storage can differ between contexts. **Import backup** accepts original or Version 2 exports. Confirming replaces current progress, so export a copy first.

## Local development and tests

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1` and visit [the local app](http://127.0.0.1:8000/). No packages or build step are needed. Open [tests.html](http://127.0.0.1:8000/tests.html) for browser checks of all 78 positions, pitch spellings, answer sets, progression, tracking, migration and backup validation. These tests use in-memory data.

For device testing, check portrait and landscape scrolling, open strings and fret 12, pause/resume, phase changes and JSON restore in a disposable browser profile. Check Safari and the Home Screen launch separately.

## GitHub Pages

After review, commit and push the static files to the branch configured in **Settings → Pages**. For branch deployment, select **Deploy from a branch** and the repository root on that branch. Keep index.html, style.css, core.js, app.js, manifest.webmanifest and the three PNG icons together. Relative paths support the existing /fretboard-fifteen/ project URL. Verify the deployed app and tests.html after the Pages workflow finishes.
