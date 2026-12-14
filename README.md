# Meditation Player — setup

A single web page that plays your Google Drive .mp4 files and YouTube videos. It has numbered videos, per-person profiles, playlists, a weekly schedule, and "play by number" (e.g. `3, 7, 12` or `4-9`).

There is no server and no database. Everything is stored in **`player-config.json`**, which the app creates inside your Drive video folder.

**Files to host**, all together in one folder, served over **https**:
- `index.html` and `sw.js`
- `manifest.webmanifest`
- the `icons/` folder (`icon.svg`, `icon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`)

**Home Screen:** on iPhone, open the player in Safari → Share → **Add to Home Screen**. It shows the logo and the name "Meditation". If you added it before this version, delete the old icon and add it again; iPhones keep the icon from when it was added. To use your own logo, replace the files in `icons/` with your design at the same sizes and names.

---

## 1. Google Cloud setup (one time, about 15 minutes)

Google renames these screens from time to time. The steps stay the same.

1. Go to <https://console.cloud.google.com> and create a project (e.g. "Meditation Player").
2. **APIs & Services → Library →** search **Google Drive API** → **Enable**.
3. **Google Auth Platform / OAuth consent screen:**
   - User type: **External**. App name: Meditation Player. Add your email.
   - **Data access / Scopes:** add `https://www.googleapis.com/auth/drive`.
   - **Audience / Test users:** add every family member's Gmail address. Leave the app in **Testing**; there's no need to publish it.
4. **Clients / Credentials → Create OAuth client ID → Web application.**
   - **Authorized JavaScript origins:** your hosting address, e.g. `https://yourname.github.io`.
   - Add `http://localhost:8000` as well if you want to test locally.
   - No redirect URI is needed.
5. Copy the **Client ID** and paste it into `index.html`:
   ```js
   const CLIENT_ID = '1234567890-abc...apps.googleusercontent.com';
   ```

## 2. Drive folder

- Put the .mp4 files in one folder. Subfolders are not scanned.
- Share the folder with each family member as an **Editor**. Editor access is needed because everyone saves playlists to `player-config.json`.

## 3. Host it

**GitHub Pages:** create a repo, upload `index.html` and `sw.js`, then go to Settings → Pages → deploy from the main branch. Use the resulting `https://…github.io/<repo>/` origin in step 1.4. The origin is just `https://yourname.github.io`, without the repo path.

**Local test:** run `python -m http.server 8000` in the folder, then open <http://localhost:8000>.

## 4. First run

1. Open the page and sign in with Google. Expect a one-time **"Google hasn't verified this app"** warning: click **Continue**. This is normal for a private family app in Testing mode. **Tick the Drive checkbox** on the permission screen.
2. Paste the Drive folder link.
3. Create your profile. The app numbers every video in the folder, in name order.
4. In **Settings → Copy family link**, send the link to family. It opens straight to the same folder, and they sign in with their own Google account.

---

## How it works

- **Numbers** are permanent. A new file added to Drive gets the next number on sync; the app also syncs quietly on every open. Removed files are flagged "missing", and their numbers are never reused.
- **YouTube:** paste a link in Library. It gets the next number like any other video.
- **Playlists and the calendar** belong to each profile. In Playlists → Calendar, tap a day to add playlists to that date only, or tick "Every <weekday>" to repeat weekly. The Play tab shows everything planned for today. When creating or editing a playlist, pick from the list below it: **Catalog** shows the linked meditations by section and **All files** shows every shared and device file. Search, tap ＋ to add, and ✓ shows what's already in the playlist. "Or add by number" still accepts `3, 7, D1`.
- **Right now** (top of the Play tab) suggests one meditation for this moment. It uses the time of day, the Home/Away and Sitting/Lying toggles (remembered on the device), today's calendar plan, programs due today, how recently each meditation was played and how it usually feels. **Another** shows the next best. The first time you play a meditation that has an introduction, the intro plays first.
- **Practice programs** (Play tab): pick a meditation, a length (7, 21, 40 or any number of days) and a time of day. A day counts when you finish the meditation, hear most of it, or open it in Drive's player. Each program shows day dots, a streak (🔥), missed days and "Done today", and stays until you remove it. Programs due today come first in Right now.
- **How do you feel?** After a meditation finishes, or you stop it after at least a minute, a small card asks for a 1–5 rating and an optional note (Skip is fine). Ratings show in History, in a "How they feel" summary, and as an average on catalog rows.
- **History** (its own tab) records what each profile played, when, for how long, and whether it finished. Days you played something get a ✓ in the calendar, and catalog items show when they were last played.
- **Play by number** works from any profile without saving anything.
- **Keep offline (Drive files).** Tap ⋯ → Keep offline next to a Drive file in Library to keep a copy on that phone or computer under the **same number**. The number then plays from the copy, with or without internet, and even when Google Drive has paused downloads of the file (its download limit). Nothing else changes: playlists, the catalog and play-by-number all keep using the shared number. In the ⬇ window you can:
  - **Save from Drive** (needs internet; counts as one download).
  - **Choose the same file from this device** — for when Drive's limit is already hit or downloads are turned off. The player warns you if the size differs from the Drive file.
  - **Use a D-file already saved here** — it moves to the shared number, and playlists and catalog links that used the D-number follow.
  - **Remove the copy.**
  Copies are per device. A row shows "offline ✓", or "older copy" if the Drive file changed after saving (save it again). If a copy is missing or can't play and you're online, the player streams from Drive instead.
- **Offline file for a catalog meditation.** In Edit catalog → ✎, "Offline file on this device" lets you pick a file saved on this device (or add one). That meditation's ▶ then plays the device file, with or without internet; other devices — and this one if the file is cleared — use the link. It's mainly for YouTube entries (the player can't save YouTube videos); for a Drive file in the library, use ⬇ in Library instead, so the field is hidden for those. The choice is stored on the device only, and can be changed while offline. History, moods and programs count it as the same meditation.
- **Backup (Settings → Backup).** *Download backup* saves one .html file with the catalog (links, notes, icons), the numbered library with Drive/YouTube links, every profile's playlists, programs and history. It opens in any browser without this website. *Restore from a backup…* puts it all back (replaces the current data for everyone on the folder). *Catalog as spreadsheet* gives a .csv for Excel/Sheets. Google Drive also keeps older versions of `player-config.json` (right-click → Manage versions).
- **Playback speed.** The speed button in the player (.5× to 2×) is remembered per profile on each device. It works for Drive files, offline copies, device files and YouTube (YouTube rounds to the speeds it supports and says so). Restricted Drive files that open in Drive's own player use that player's ⚙ setting instead.
- **Colour scheme (Settings → Appearance).** Auto (follows the device's light/dark), Night sky, Ivory, Dawn, Forest, Saffron and High contrast. Saved per profile on each device.
- **Lock screen, Control Center, headphones and car buttons.** While a Drive file, offline copy or device file plays, its title shows on the lock screen with play/pause, next/previous and ±15 s. YouTube and Drive's own embedded player show their own controls instead. On iPhone, Safari may pause *video* when the screen locks; audio files keep playing.
- **Continue where you left off.** Each profile's position in each file is remembered on the device (after 30 s; cleared when you finish). Playing that file again starts where you stopped, with a "Start over" button, and the Play tab shows a "Continue" card for the latest unfinished one.
- **Tabs at the bottom on phones.** Play · Library · Playlists · Me (History and Settings are inside Me). Computers keep the tabs at the top.
- **Home screen layouts (Settings → Appearance, per profile on each device).**
  - *Classic* — the catalog page as before.
  - *Simple · number pad* — big keypad, the chosen file's name shown before playing, one Play button, recently played numbers, and playlists. "＋ another" queues several numbers.
  - *Journey* — one catalog series as a path: what's done (with how it felt), the next one with "Play with intro / Skip intro", and what's still to come. "Done" uses the same rule as programs (finished or ≥80% heard).
- **Calm view player.** A full-screen player with large play/pause and ±15 s buttons and an optional breathing guide (4 in · 4 hold · 6 out) that covers the video while it keeps playing. Open it with "◐ Calm view" in the player, or choose it as the Player style so it opens every time. Esc or ⌄ leaves it without stopping.
- **Mini player.** When the player scrolls out of view, a slim bar (title, play/pause, next, progress) stays above the tabs on every tab. Tap it to go back to the player (or to Calm view, if that's your player style).
- **Player controls.** Large ⏮ −15 ▶/❚❚ +15 ⏭ buttons; Loop, speed, 📌 This file, Calm view, Fullscreen and Stop below.
- **Speed for one file.** Tap 📌 This file to give the current file its own speed; others keep the usual speed. Tap again to undo.
- **Library rows** show ▶ and ⋯. The ⋯ menu has Add to queue, Keep offline, Change number, Rename (and Remove where allowed).
- **Playlists: offline status and Save offline.** Each playlist shows "2 of 3 offline" or "all offline ✓". *⬇ Save offline* saves all its Drive files on this device in one go (keep the app open). YouTube and view-only files still need internet.
- **Jump to a section.** Chips under the catalog search jump straight to a section (and open it if it was collapsed).
- **More home screens:** *Today* (greeting, Continue, Right now, streak and this week's sessions, programs, today's plans, playlists; "Browse all meditations" shows the catalog) and *Shelves* (rows to browse: for this morning/evening, lying down, ready offline, not tried yet, then each catalog section; Play all per row; search).
- **Backup to Drive.** Settings → Backup → *Save a dated copy in the Drive folder* writes `meditation-player-backup-YYYY-MM-DD.html` into the folder (needs edit access to the folder).
- **Breathe tab — guided breathing.** Anulom Vilom (alternate nostril, with left/right cues), Bhramari (humming bee), Kapalbhati (counted rounds with rests, with a safety note), Box breathing, 4-7-8 and Calm breathing. An animated circle, soft chimes and optional spoken guidance (the phone's built-in voice) lead each step; *Adjust* sets rounds and counts (saved per profile on the device). Sessions of 30 s or more go into History, with the "How did it feel?" prompt; the card shows the last 7 days and a breathing streak. The screen stays awake during a session. *Daily reminder* downloads a calendar event that repeats every day at your time (open it and tap Add).
- **Silent meditation (Breathe tab).** A timer for sitting in silence: choose minutes, an optional interval bell, and the sound (White noise by default, Pink noise, any other built-in sound, your music, or bells only). A bell opens the sitting and three bells close it; it counts in History and the streak.
- **Indian music (Breathe tab → Music & sounds).** Made by the app, offline: Tanpura, Shruti box, Temple bells; Bansuri in Bhairav, Ahir Bhairav, Bhupali, Yaman, Desh, Bageshri and Malkauns; Santoor in Bhupali, Desh and Malkauns. The flute and santoor improvise phrases in the raga each time, so no two listens are the same. *For this time of day* picks a raga that suits the hour; *Surprise me* picks any piece; *Change piece* moves to another piece every 5/10/20 minutes. Choose the key (Sa) and tanpura tuning (Pa/Ma/Ni). These are also available as the background for breathing and the Silent meditation timer.
- **Music & sounds (Breathe tab).** Built-in sounds made by the app — Soft drone, Om drone, Singing bowls, Rain, Ocean waves, White noise, Pink noise, Deep noise, Theta binaural (headphones) — work offline. *Your music*: in Library tap ⋯ → *Use as background music* on Drive or device files; play one, Play all, Shuffle, Next. One volume slider, a stop-after timer, and a ♪ chip in the header to stop. Music can play under a meditation, and a breathing practice can start a background sound automatically (Background setting). YouTube can't be used as background music. On iPhone, sound may pause when the screen locks.
- **Do Not Disturb (Settings).** Websites can't switch it on themselves. On iPhone, make a Focus called "Meditation" and a Shortcut that turns it on (steps are in Settings); then a 🌙 Focus button in the player and in breathing sessions runs it — tap ◀ at the top-left to come back. Android steps are shown on Android. Option: keep the screen awake while a meditation plays.
- **Press and hold** (or right-click) a catalog meditation, a Library file, a queue entry or a playlist for its options: Play, Play next, Add to queue, Add to a playlist, Introduction only / Introduction then meditation, Alternate, Keep offline, background music, change number, rename, edit; for queue entries Play now / Play next / Remove; for playlists Play, Play shuffled, Add all to the queue, Save offline, Edit.
- **＋ on catalog rows** adds that meditation to the queue (starts playing if nothing is playing).
- **Introductions** are hidden by default; rows that have one show an **Intro** button that opens just that row's introduction. ⋯ → Show intros shows them all.
- **Library sections** (Online / Offline) fold away with a tap on their heading; remembered on the device.
- **Lock screen artwork:** while a Drive file, offline copy or device file plays, the lock screen shows a frame from the video (or, for audio, a card with its number and title) next to the title. YouTube shows its own thumbnail.
- **Calm view** always shows the queue under the controls.
- **Focus off:** a second Shortcut (Set Focus → Turn Off) adds a ☀ Focus off button next to 🌙 Focus.
- **Journal (Me → Journal; Journal tab on computers).** Write about any day and add photos; the day's sessions are listed at the top. Entries are saved privately in this browser on this device only (not in Drive, not visible to family); photos are resized to save space. *Export journal* saves one .html file with all text and photos (opens in any browser); *Restore from an export* puts it back, e.g. on a new phone.
- **Library** has two sections. **Online** holds the shared Google Drive and YouTube files, numbered 1, 2, 3… **Offline · On this device** holds files you add from the phone or computer you're using; on iPhone, adding opens the Files app, including iCloud Drive. Device files are copied into the browser on that device only and get their own numbers, **D1, D2…**, so they never use up the shared numbers. Use D-numbers anywhere you'd use a number: play by number (`2, D1`), playlists, and catalog links. Other devices show catalog links to them as "saved on another device only". Tap **#** on a device file to give it another number (e.g. D3 → D1). If that number is taken, the two files swap, and playlists and catalog links follow the change. While offline, a change that would affect a playlist is refused until you are back online.
- **Offline:** once the player has been opened online on a device, it also opens with no internet. It shows an **Offline** badge and plays only files saved on that device. Plays are recorded and saved to Drive when you're back online. Other changes need a connection.
- **iPhone tip:** add the player to your Home Screen (Share → Add to Home Screen). Otherwise Safari may clear saved files and the offline copy if the player isn't opened for a while.
- **Catalog** (Play tab) lists the meditation series. It's shared by the whole family and saved in `player-config.json`. The bar above it has search, **Filter** (when, where, position) and a **⋯** menu with Show notes, Show intros, Select to play and Edit catalog. In **Edit catalog** you set each item's file (library number, D-number or link), an optional introduction video, an optional **alternate video** with its own label (e.g. "Short version"), the time, place and position icons, and a shared note. **Show intros** hides or shows the introduction lines; each device remembers the setting. Links follow files when you renumber them. **Auto-link from library** matches catalog titles to file names; files with "intro" in the name become introductions.

## Honest caveats

- **Not tested against real Google sign-in or Drive.** The page logic and parsers were checked here, but the Drive streaming path (service worker → Drive API) needs your Client ID to test. Try one Drive video and one YouTube video first, and tell me what you see.
- **Sign-in lasts about 1 hour.** That's Google's limit, and renewing it needs a tap because there's no server. Within the hour, leaving and coming back (even if the phone reloads the page) needs no sign-in. After the hour, the player still opens normally: the catalog, history, YouTube and files saved on the device all work, and a yellow bar offers a one-tap **Sign in**. Playing a Drive video or saving a change also signs in on that tap, and a Drive video resumes where it stopped.
- **The Drive scope is broad.** `drive` (full access) is used so every family member can save playlists to the shared config file. Narrower scopes don't allow that for files another person created. The token is only used by this page, in the browser.
- **Some YouTube videos won't play:** those with embedding disabled, age-restricted, or private. The app skips them with a message. Ads play unless the browser is signed in to YouTube Premium.
- **iPhone/iPad:** the first YouTube video in a queue may need a tap to start, because Safari limits autoplay. Drive streaming on Safari is the most likely place for surprises.
- **Two people saving at the exact same second:** each save re-reads the latest file first, so normal use is safe, but a true simultaneous save could lose one change.
- **Profiles are not passwords.** Anyone signed in can pick any profile.
- **Very large files:** Drive applies daily download limits per file. That's not an issue for family viewing, but heavy repeat play of one huge file could hit it.
