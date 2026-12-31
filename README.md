# Meditation Player — setup

A web app that plays your Google Drive .mp4 files and YouTube videos. It has numbered videos, per-person profiles, playlists, a weekly schedule, and "play by number" (e.g. `3, 7, 12` or `4-9`).

There is no server and no database. Everything is stored in **`player-config.json`**, which the app creates inside your Drive video folder.

**Files to host**, all together in one folder, served over **https**:
- `index.html` and `sw.js`
- the `js/` folder (26 files) and the `css/` folder (`app.css`)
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

**GitHub Pages:** create a repo, upload everything listed under *Files to host*, keeping the `js/`, `css/` and `icons/` folders as folders, then go to Settings → Pages → deploy from the main branch. Use the resulting `https://…github.io/<repo>/` origin in step 1.4. The origin is just `https://yourname.github.io`, without the repo path.

**Updating from the one-file version:** upload the new `index.html`, `sw.js` and the `js/` and `css/` folders. Nothing else changes: your playlists, journal, history and settings stay where they were. The first time it opens online, the app saves the new files for offline use.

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
- **Pictures on tiles and rows.** In order: a picture you chose; YouTube's thumbnail; **Drive's own thumbnail** for Drive videos (read with the folder scan; the app keeps a copy on this device so it shows offline and after Google's link expires, a few hours later. If Google refuses the copy, e.g. for files owned by someone else, the link is used while it lasts); a frame saved when the video played on this device; otherwise a colour with a drawn motif (audio files, and anything whose picture fails to load). Nothing is sent anywhere to get these.
- **Listen page.** Continue, Right now and Today sit at the top as three small tiles in one row; tapping one opens that card underneath (tap again to close). Play by number is behind **#** in the catalog toolbar (⋯ → *Always show Play by number* keeps it open). The sections are one **Jump to ▾** menu with counts. Search has its own line.
- **Your own affirmation groups.** ＋ New group (on the practice grid and in the editor's tabs) creates a group with its own name, icon and colours, shown and practised exactly like Health, Relationships and the rest: its own tile, title screen and colours, a place in Quick and Full practice, and in the subliminal maker. ✎ Edit group renames or recolours it; Delete group moves its affirmations to My affirmations. Saved with your affirmations (`affirm.groups`).
- **📝 Notepad.** A switch at the top of the catalog (Catalog | 📝 Notepad) shows the same catalog as a ruled page for today. Each line plays whatever that entry is linked to (unlinked lines show *Link*, which opens the entry's editor). Tick lines to pick them for today; **Play my picks** plays the ones not yet played, in page order. *Not played / ✓ Played* ticks itself when History shows the file finished today (with the time), and can be set by hand. Hand marks stay in the notepad: they never touch History, programs, the calendar ✓ or the skip-played question. Picks and marks are per person and per day (a new day starts a fresh page), saved in the Drive config so they follow you to your other devices. All / Picked switches what's listed. The catalog itself is never changed by the notepad.
- **Catalog sections.** Basic Innerwork (5), Advanced Innerwork (6), Super Advanced Innerwork (5), Shared Field Master Class (13) and Subliminal Meditations (23), from the *Original Systematic Inner Work* chart. A catalog made before the three Innerwork sections existed gets them once, at the top, on the next open; nothing already there changes (links, notes, order). Entries whose name matches exactly one library file are linked to it automatically; link the rest with ✎. A section you delete stays deleted.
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
- **Resume an unfinished playlist.** If you stop part-way through a playlist (or any queue of 2+ files) — Stop, closing the app, or leaving it paused — the Continue card shows it: *Morning playlist · 2 of 5 done · stopped in #3 at 7:12*, with **▶ Resume playlist**. It starts the file you were on where you stopped, then carries on with the rest. The playlist's row on the Playlists tab shows *⏸ Stopped at 3 of 5 · Resume*. Resuming uses the playlist as it is now, unless files were added, removed or moved in the queue while it played: then it resumes that exact queue. If the file you were on was removed, it starts at the next one.
  - **Playing one file never loses the list.** While a list plays, ▶ on another file plays it now and the list carries on after it (＋ adds it to the end, *Play next* puts it next). While nothing plays but a list is waiting on Today, ▶ asks *Add to “Morning practice”?*: **▶ Play now, then the list** (it joins the list at the stop point; anything you add afterwards is kept for Resume) or **Play just this** (the list stays on Today until you build a new queue of two or more files). ＋ asks the same with **＋ Add and resume** / **Start a new queue**. Tapping the file the list stopped at just resumes. Finishing the queue clears it; *Not now* forgets it; it's kept for 14 days. The Start sheet's first tile becomes *Resume*.
- **Autoplay.** Settings → Playlists → **Autoplay**: *On — next file starts right away* (default) · *On — after a 10-second / 30-second / 1-minute pause* · *Off — stop after each file*. Per profile. With a countdown, an *Up next in 9 s: “…”* card appears under the player with **▶ Play now** and **Wait**; with Autoplay off it shows *✓ Finished. Up next: “…”* and **▶ Play next** — and the player's big ▶ (or the video's / lock screen's ▶) also starts the next file instead of replaying the one that finished. The card also has the setting, so you can change it on the spot. The last file of a playlist and single files just finish. On a locked iPhone, a countdown may not start the next file until you open the app — *On — right away* is the dependable choice for listening with the screen off.
- **Pick up on another device.** Signed in on two devices with the same profile, your place follows you through the Drive folder: the spot reached in each Drive or YouTube file (the Continue card) and the unfinished list on Today (Resume). The cards say where it came from, e.g. *stopped at 7:12 · today on Ajay's iPad*. It's sent a few seconds after a file stops, when you leave the app, and at most once a minute while something plays; the other device picks it up when it's opened or brought back after a minute. The newest wins, a finished or forgotten list too. Files saved on one device (D-numbers) keep their spot on that device only. Device names come from Settings (this device's name).
- **Skip what you've already played today.** When you start a playlist and some of its files were already played today on this profile (on their own, in another playlist, or on another device after sync), it asks: *1 of 3 played today* with their names, **Play all 3** or **▶ Skip them · play 2**. A file counts as played when it finished or at least 90% was heard; just starting it doesn't count. If every file was played it offers *Play them again* or *Not now*. With Skip chosen, the skipped files **stay in the queue**, dimmed, with *✓ played today · will be skipped* (the heading says e.g. *Up next · 3 · 2 skipped*); tap ▶ on one to play it anyway. Next also passes over files you finish elsewhere while the playlist is running. Tick *Always skip them without asking* (or Settings → Playlists) to skip without the question. Resuming a stopped playlist never asks.
- **Tabs at the bottom on phones.** Play · Library · Playlists · Me (History and Settings are inside Me). Computers keep the tabs at the top.
- **Home screen layouts (Settings → Appearance, per profile on each device).**
  - *Classic* — the catalog page as before.
  - *Simple · number pad* — big keypad, the chosen file's name shown before playing, one Play button, recently played numbers, and playlists. "＋ another" queues several numbers.
  - *Journey* — one catalog series as a path: what's done (with how it felt), the next one with "Play with intro / Skip intro", and what's still to come. "Done" uses the same rule as programs (finished or ≥80% heard).
- **Calm view player.** A full-screen player with large play/pause and ±15 s buttons and an optional breathing guide (4 in · 4 hold · 6 out) that covers the video while it keeps playing. Open it with "◐ Calm view" in the player, or choose it as the Player style so it opens every time. Esc or ⌄ leaves it without stopping.
- **Mini player.** When the player scrolls out of view, a slim bar (title, play/pause, next, progress) stays above the tabs on every tab. Tap it to go back to the player (or to Calm view, if that's your player style).
- **Player controls.** Large ⏮ −15 ▶/❚❚ +15 ⏭ buttons. Below them, one quiet row of small icons: speed (1×), loop, ◐ Calm view, fullscreen (and 🌙 Focus on iPhone if turned on), with ■ Stop at the end. Icons turn gold when they're on. The video's own progress bar (tap the video) shows where you are. The queue line reads *Up next · 2*.
- **Speed for one file.** Tap the 📌 next to the speed, then choose a speed: the current file keeps it; others keep the usual speed. Tap 📌 again to undo.
- **Add videos from your list** (Library → *＋ Add videos from your list*, or ⋯ on the Play page). Paste a note just as it is, one video per line with its number, name and YouTube or Google Drive link (e.g. `#12 Morning meditation https://youtu.be/…`); a name on one line with its link on the next works too, and the number can be `#12`, `12.`, `12 -` or `(12)`. *Check my list* shows each video with its thumbnail, the number it will get and what was found:
    - the list's own number is used when it's free; when it's taken (in the app, or by another line) the video gets the next free number and the row says so; change any number or name before adding;
    - each Drive link is opened with your Google account first; one that can't be opened is left out (with how to fix the sharing), and can be put back;
    - Drive folder links and lines without a link are listed as not added;
    - videos already in the app are recognised; with *Use the names and numbers from my list* they take the list's name and number (playlists follow);
    - they're added to a section on the Play page (*My list*, or one you name) in the list's order, and to the Library;
    - *Also keep the Drive videos on this phone* saves offline copies one after another (YouTube always needs internet).
  Drive files added this way don't have to be in the app's Drive folder; folder sync leaves them alone. Older Drive share links (with `resourcekey` in them) may not play: open the file in Drive and share it with the account.
- **Copy as a list** (Library) copies every online video as `#number name - link` lines, the same format, to share with family or keep as a backup.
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
- **Focus reminders (Settings → Do Not Disturb, per profile, off by default).** The app can't see or switch Focus, so it reminds you: when a practice starts (player, breathing, meditation, affirmations, jap, yoga) a card asks *Is Focus on?* with *It's on* · *Turn on with Shortcut* (if set up) · *Skip* · *Not today*. When the practice ends or you press Stop, if you said it was on: *Remember to turn Focus off* with *Done* · *Turn off with Shortcut* · *Keep it on* (the next practice within an hour then doesn't ask). Once per practice — a whole playlist is one. The cards hide themselves after 25–40 s.
- **Quicker than the Shortcut trip:** iPhone always switches to the Shortcuts app to run a shortcut, and a home-screen web app can't be returned to automatically. Control Center (swipe down from the top-right → Focus), the Action button or Back Tap set to your Focus shortcut, a Focus schedule, or Siri all switch Focus without leaving the app.
- **Affirmations (top of the Breathe tab).** 24 starter affirmations across four areas (Health, Relationships, Work & purpose, Money & abundance), each area with three kinds: *Thank you* (gratitude for what you have), *It is done* (the goal, as if already true) and *I love doing this* (the habit that gets you there).
  - **Today's affirmation** changes daily (favourites first). **Quick** = one per area (~2 min), **Full** = all that are on, **♥ Favourites**, or one area.
  - **The session:** full screen, colours change per area, words appear one by one. Tap *I said it* for each repetition (1–7×, default 3); soft chimes; ‹ to go back, ♥ to favourite. 🔊 reads each one aloud; ⏵ runs it by itself. Background music is your choice (default: Indian music for the time of day). On a computer: → / Space = said it, ← = back, Esc = end. Sessions count in History, the journal's *Today's practice* and the streak.
  - **✎ Make them yours:** edit any wording, turn ones off, add your own, mark favourites, and fill in *Your details* (partner's name, healthy weight, next role, income goal, savings %). Statements with a blank are left out until it's filled. Includes a short guide to writing strong affirmations, and *Bring back the starter set*.
  - **Private:** affirmations are stored inside the journal, so a passphrase-protected journal encrypts and syncs them too, and they're included in the iCloud copy. On a locked journal the card asks you to unlock first. If two devices edit affirmations before syncing, the later edit wins.
  - The morning journal page has a *Begin* button that starts a Quick session.
- **Breathing voice in English, हिन्दी or मराठी** (Breathe tab → Voice). Every spoken cue is translated; the screen text stays English. Uses the phone's Hindi voice (on iPhone, add one under Settings → Accessibility → Spoken Content → Voices → Hindi, e.g. Lekha). Marathi uses a Marathi voice if the device has one, otherwise the Hindi voice reads the Marathi words. With no Hindi voice the guidance stays in English and the card says why.
- **Online recordings (Breathe → Music & sounds; need internet).** Ten real recordings streamed from Freesound, no downloading: singing bowls (big Tibetan bowl, small bowl, crystal bowl drone, the lighthouse bowls), chanting (deep Om chant, Tibetan overtone chant), tanpura (acoustic, electronic in C) and nature (gentle rain with distant thunder, blackbirds at dawn). They appear in every background-sound picker (marked 🌐) and as *Bowl sound* in the meditations. Credits and licences are listed under the section. On iPhone their volume follows the phone's volume buttons.
- **Pinned bars.** The tabs at the top of a page (Catalog / Playlists / Files, Affirmations / Jap / Breathe, History / Settings, ‹ back) stay under the header while you scroll. In the new navigation styles the bottom tab bar is pinned at every screen width (landscape, iPad, desktop too); in Classic on wide screens the top tabs stay pinned.
- **Guided meditations (Breathe tab, or Practice → Breathe).** Two sessions that are led by sound rather than a voice:
  - **Ānāpānasati** (mindfulness of breathing; 10, 20, 30 or 45 min): settling, knowing the in- and out-breath, long and short, the whole body, calming, ease, the mind, letting go, a long silent rest, then returning. A soft bowl marks each step and the words appear on screen. The glowing orb drifts slowly and is not a pace to follow; you just notice your natural breath.
  - **Chakra meditation** (10, 15, 21 or 30 min): settling, then the seven centres from root to crown, then returning. Each centre has its own colour on a seated figure, its bija sound (LAM, VAM, RAM, YAM, HAM, OM, silence), a bowl and a soft hum tuned to it (the crown is silent). The hum can be turned off.
  - **Voice:** *Bells and words on screen* (default), *Phone voice, slow and soft*, or *Your own voice*: record each step once and it plays back at that step (steps you skip just ring the bowl; recordings stay on this device).
  - **Chakra visuals:** each centre appears as its lotus (Muladhara 4 petals and a square, Svadhisthana 6 and a crescent, Manipura 10 and a downward triangle, Anahata 12 and a six-pointed star, Vishuddha 16 and a circle, Ajna 2 petals, Sahasrara a thousand-petal lotus) with its Devanagari bija letter in the centre. The petals turn slowly, the glow breathes, light rises behind it, and a small spine on the right shows where you are. Settling and returning show the seated figure.
  - **Bija chant:** every few breaths during each centre, a soft chanting voice made in the app sings its bija (LAM, VAM, RAM, YAM, HAM, OM) with a temple echo, lower at the root and rising toward the brow; the crown stays silent. Or choose *Your own recordings* (record each sound once; any you skip use the app's voice) or *Off*.
  - **Ānāpānasati in हिन्दी:** choose English or हिन्दी on the card; the words on screen and the phone voice follow.
  - **Use a recording instead:** pick any track from your library (for example a downloaded guided session) under *Session*; Begin plays it in the normal player and it counts toward your breathing streak.
  - **Bowl sound:** *Use a recording…* replaces the built-in bowl with a real singing-bowl file (saved on this device).
  - Optional background (silence by default), ⏸ pause, and sessions count in History, the journal's *Today's practice* and the breathing streak.
- **📿 Jap Mala (Breathe tab).** Built-in mantras shown in Devanagari with transliteration: Om Namah Shivaya, Om, Om Gam Ganapataye Namah, Shri Ram Jai Ram, the Hare Krishna mahamantra, Gayatri, Om Namo Bhagavate Vasudevaya, Shri Swami Samarth, Ho'oponopono. You can add your own (synced with your profile).
  - **📿 Slide:** a strand of beads (Rudraksha, Sandalwood, Tulsi or Crystal). Pull down with your thumb, one bead per pull, with a wooden click; a short tap also moves one bead. At 108 the sumeru (with its tassel) arrives, a bell rings and the mala turns so you never cross the sumeru.
  - **👆 Tap:** tap anywhere; a ring of 108 beads fills up. **⏵ Auto:** counts by itself every 1.5–15 seconds, with ⏸ pause and optional chanting in the phone's Hindi voice.
  - **🎙 Chant:** a fourth way to count. Record yourself chanting the mantra once (Settings & your own mantra → *🎙 Record it*), or pick an audio file with one repetition. It plays on repeat and each repetition moves one bead, with an adjustable pause between chants (none to 3 s) and ⏸ to pause. One recording per mantra, saved on this device only.
    - The clip can also come from your library (a Drive file or a file on this phone) or an https link: *Or use a clip from your library or a web link*. It's copied into the app so it then works offline. YouTube can't be used as a clip, and many websites block copying (CORS); a file in your Drive folder or your own GitHub Pages site works. A clip longer than 30 s gets a note suggesting Count along instead.
  - **🎧 Along (count along with a long recording):** a fifth way to count. Choose the recording under *Settings & your own mantra → Count along with*, per mantra: any library item (Drive, YouTube or a phone file) or one of the online chants. Begin, then tap the beads each time a repetition ends. After 3 taps the app knows the pace and counts by itself while the recording plays. Any later tap counts that bead and nudges the pace (re-sync), quick double taps count once, and ↶ undo works. Counting stops whenever the audio is paused, from the ⏸ button or from the player. If no recording is chosen, Begin falls back to Tap mode with a note. Works best with recordings that keep a steady pace.
  - **Your voice (pitch, speed, echo, clean-up):** settings under any of your recordings (jap chant, meditation steps, bija sounds), applied to all of them on this device. The original recording is always kept.
    - **Pitch:** Natural, *A little deeper*, *Deeper*, *Much deeper* (about 1, 2½ and 4 semitones lower). Deeper no longer slows the voice by itself.
    - **Speed:** 0.5× (half speed) to 2× (double), in small steps near normal (0.85, 0.9, 0.95, 1.05, 1.1, 1.15 …), without changing the pitch.
    - **Echo:** none, *Small room*, *Temple* or *Large hall*. The echo now fades out completely instead of being cut off. In 🎙 Chant mode the next repetition starts as your voice ends, with the echo still ringing underneath, so an echo doesn't slow the count.
    - **Clean start and end** (on by default): removes the silence, clicks and noise before your voice (such as the tap on Record), fades in softly, and after your voice keeps the same length of time but makes it truly silent (the tap on Stop is gone; the breath before the next bead stays).
    - **▶ Original** plays the recording untouched, to compare.
    - **Saving as audio files:** ⬇ *Save* next to a recording gives one file as you hear it (.wav). *⬇ Save all my recordings* gives a .zip with every recording as you hear it plus the untouched originals in an `originals` folder. On iPhone choose *Save to Files* (iCloud Drive), since recordings otherwise live only in this browser on this device. To put a jap recording back, use *Use an audio file…*.
  - **Speak the mantra with each bead** (setting): the phone's Hindi voice says the mantra on every bead in Slide, Tap and Auto. It sounds synthetic; a recording sounds far better.
  - ↶ undoes one bead; ◐ dims the screen; the screen stays awake; optional background music. On a computer: Space = one bead, Backspace = undo, Esc = end.
  - **Beads per round** (Settings): 108 by default; also 9, 11, 21, 27, 54 or any number from 1 to 1008. The ring, strand, sumeru and round count follow it; a jap you continue keeps the size it started with.
  - **Daily target** (1–21 rounds), today's progress, 7-day dots, streak (days with at least one mala), and a **lifetime count per mantra** (the card shows the selected mantra's today and lifetime, plus *Lifetime by mantra* with every mantra and the total) kept in player-config so it follows you across devices (counts made offline are added when you're back online).
  - If the app closes mid-jap, the card offers **Continue** from the same bead. Sessions appear in History and the journal's *Today's practice*.
  - Limits on iPhone: web pages can't use the volume buttons or vibrate, so counting is by touch, with sound. Android phones get a light vibration per bead.
- **Navigation styles (Me → Settings → Appearance → Navigation).** Chosen per person on this device, so each family member can have their own:
  - **Classic** (default): Play · Library · Playlists · Breathe · Me.
  - **A · By activity:** Today · Listen (Catalog / Playlists / Files) · Practice (Affirmations / Jap Mala / Breathe) · Journal · Me (History / Settings).
  - **B · Three tabs:** Today · Explore (big tiles that open Meditate, Playlists, Affirmations, Jap Mala, Breathe, Journal) · Me (History / Files / Settings).
  - **C · Start button:** Today · Listen · a big centre ▶ that opens quick starts (Continue, Affirmations, Jap, your breathing practice, today's playlists, Silent sit) · Journal · Me (History / Practice / Settings).
  - **D · Progress:** Practice (tiles with today's status) · Listen · Progress (streak, minutes this month, lifetime jap, last 7 days, jap by mantra, History) · Me (Settings).
  - **E · Day rhythm:** Now (suggestions change: morning, daytime, evening) · Listen · Practice · Me (History / Journal / Settings).
  - **Simple:** one screen of big buttons (today's playlist, breathing, jap, affirmations), no tabs; *Change how the app looks* at the bottom switches back.
  - **Today / Now** shows your day: Continue, affirmations, jap progress toward your target, your usual breathing practice, today's planned playlists and the journal, each with one tap to start. Your Home screen choice (Classic, Today, Shelves, Journey, Simple) still applies to the Catalog page under Listen.
- **Calendar: repeating playlists.** Tap a day, pick a playlist and how it repeats: *Only this day*, *Every day*, *Weekdays*, *Weekends*, *Chosen days of the week*, *Every few days* (2–60) or *Monthly on the same date* (the 31st falls on the last day of shorter months). Set *Starts* and an optional *Until*, or use the 1 week / 1 month / 3 months / No end buttons. Tapping ✕ on a repeating playlist offers *Skip just this day*, *End it before this day* or *Remove the whole repeat*. Older "every Monday" plans keep working.
- **Calendar on a phone: labels and colours.** Each playlist can have a 1–3 character label (letters or an emoji, e.g. *AM*, *ॐ*) and a colour, set in its editor; without them it shows its initials in a colour of its own. Phone-width calendars show the labels in each day; wider screens show the names. A key under the month lists which label is which, and **Upcoming** lists the next 7 days with full names (today's with ▶).
- **Reorder by dragging.** In the queue (player) and when editing a playlist, hold the ⠿ grip at the right of a row and drag it up or down; the list scrolls by itself near the edges. On a computer, focus the grip and use ↑ / ↓. Reordering the queue never interrupts what's playing.
- **Signed out of Google?** A slim yellow bar offers *Sign in* or *Not now*. *Not now* hides it until you next open the app and leaves a small **☁ Sign in** button in the header. Saved files, YouTube, playlists, practices and the journal keep working; Drive files and syncing changes need sign-in.
- **Journal (Me → Journal; Journal tab on computers)** — a guided daily page. Saved in this browser on this device.
  - **☀ Morning / ☾ Evening** switch (opens on Morning from 4 am to noon, Evening otherwise; past days open on Evening). Morning: hours slept, energy, *Today I intend to*, a few morning lines. Evening: *How was today* (Hard → Great), energy, sleep, one word; *Today's practice* (sessions and breathing played that day, filled in automatically, plus anything you add like yoga or a walk); three things you're grateful for; *Dear diary* with photos and a **Full screen** writing mode.
  - **Intention check-in:** an intention set this morning (or last night's sankalpa) appears at the top of the evening page with *Did it / Partly / Not today*.
  - **⚙ Customize** turns sections on or off, per person. Hidden until turned on: *What challenged me · What I let go of*, *Tomorrow's sankalpa*, *Writing prompt* (a different one each day, *Another prompt*, *Write about this*), and the *Sunday weekly page* (mood bars for the week, practice minutes, intentions kept, gratitudes, and *What do you want more of next week?*).
  - **मराठी translation, private and on this device** (Journal → *मराठी translation*, at the bottom; then the **मराठी** button on *Dear diary*). Translates the day's entry (diary, gratitude, intention, one word, morning note and the optional sections) from English to Marathi with a model that runs inside the app. Only the model is downloaded, once (use Wi-Fi); after that it works offline. **Your journal text is never sent anywhere.** The translation is saved with the entry, encrypted like the rest of the journal, and labelled with the model that made it; if you edit the entry later it says so, and *Translate again* redoes it.
    - **Models (change any time):** *Recommended · IndicTrans2 English→Marathi* (default; about 305 MB; AI4Bharat's IndicTrans2 distilled 200M, made for Indian languages, in the int8 ONNX export by hari31416, MIT licence; light enough for an iPhone), *Small · OPUS-MT English→Marathi* (about 100–150 MB, estimated; basic quality), *Large · NLLB-200 600M* (about 900 MB; **computer only**: on an iPhone or iPad the phone closes the page while loading it into memory, so it's switched off there), or a *Custom model*.
    - **How IndicTrans2 runs:** its files are downloaded once from Hugging Face (pinned to one exact version of the export) straight into this browser's storage, then loaded with ONNX Runtime Web. Each sentence goes in as English with the language tags, and the Marathi comes out word piece by word piece. It uses the lighter of the export's two decoders, so only one copy (203 MB) is in memory; it's slower per sentence but fits on a phone. Before a download the app checks there's room and asks the browser to keep the files (and the journal) when space runs low. *Remove* deletes the files.
    - **Tested** with a small stand-in model built in the same file format (names, inputs and outputs, data files, word lists); the real model hasn't been run here. If its translations look wrong or it won't load, tell me what you see.
    - The translation engine (Transformers.js 3.8.1) is loaded from jsDelivr the first time and kept by the app for offline use.
  - **Browsing past days:** tap **📅 Past entries** near the top (closed by default) for the month calendar, search and the list of earlier entries. Picking a day opens it and closes the panel. *Privacy & backup* at the bottom is also folded up, with its status in one line; it opens by itself only when something needs you.
  - **One diary a day:** *Dear diary* (with photos and full screen) is on both the Morning and Evening pages, and it's the same entry. Notes written earlier under the old *Morning pages* still show above it as *Morning note*.
  - **Protect with a passphrase** (Journal → Privacy & backup): everything — text and photos — is encrypted on the device with your passphrase (PBKDF2-SHA-256, 310,000 rounds → AES-256-GCM) before it is stored or synced. Google, Apple and anyone who gets into those accounts see only scrambled data. **If the passphrase is forgotten the journal cannot be recovered.** An optional hint is stored unencrypted — never put the passphrase in it.
  - **Private Google sync:** kept in the hidden app-data area of *your own* Google account (not the shared meditation folder; not visible in Drive; family members can't see it). Google asks once for permission ("See, create and delete its own configuration data in your Google Drive"). On another phone or computer: Journal → *Connect a journal from another device* → passphrase. Each day keeps its newest version; photos sync too. Note: removing this app's access in your Google account settings can delete that hidden data — keep an iCloud copy as well.
  - **Lock:** *Remember on this device* opens it without typing the passphrase; add **Face ID** (device passkey) so it asks first, and it re-locks after 5 minutes away. Without *Remember*, it asks for the passphrase each time the app opens. The Face ID lock is a gate on this device; the encryption is what protects the data.
  - **Copy for iCloud Drive:** *Save a copy* makes one file, always named `Meditation Journal - <name>.html`, with the whole journal (encrypted if protected). On iPhone choose *Save to Files → iCloud Drive* and the same folder each time (replace the old copy). On a computer in Chrome/Edge it saves over the same file each time. The file opens in any browser (asks for the passphrase); *Bring in a saved copy* merges it back.
  - Change passphrase (re-encrypts everything and replaces the Google copy) or remove protection under *Change passphrase · remove protection*.
- **Library** has two sections. **Online** holds the shared Google Drive and YouTube files, numbered 1, 2, 3… **Offline · On this device** holds files you add from the phone or computer you're using; on iPhone, adding opens the Files app, including iCloud Drive. Device files are copied into the browser on that device only and get their own numbers, **D1, D2…**, so they never use up the shared numbers. Use D-numbers anywhere you'd use a number: play by number (`2, D1`), playlists, and catalog links. Other devices show catalog links to them as "saved on another device only". Tap **#** on a device file to give it another number (e.g. D3 → D1). If that number is taken, the two files swap, and playlists and catalog links follow the change. While offline, a change that would affect a playlist is refused until you are back online.
- **Offline:** once the player has been opened online on a device, it also opens with no internet. It shows an **Offline** badge and plays only files saved on that device. Plays are recorded and saved to Drive when you're back online. Other changes need a connection.
- **iPhone tip:** add the player to your Home Screen (Share → Add to Home Screen). Otherwise Safari may clear saved files and the offline copy if the player isn't opened for a while.
- **Catalog** (Play tab) lists the meditation series. It's shared by the whole family and saved in `player-config.json`. The bar above it has search, **Filter** (when, where, position) and a **⋯** menu with Show notes, Show intros, Select to play and Edit catalog. In **Edit catalog** you set each item's file (library number, D-number or link), an optional introduction video, an optional **alternate video** with its own label (e.g. "Short version"), the time, place and position icons, and a shared note. **Show intros** hides or shows the introduction lines; each device remembers the setting. Links follow files when you renumber them. **Auto-link from library** matches catalog titles to file names; files with "intro" in the name become introductions.

## Phone voice

Settings → **Phone voice** chooses the English and the Hindi voice the app speaks with everywhere (breathing, meditations, jap, yoga), with ▶ Try. *Automatic* prefers an Indian or British English voice. For more natural voices, on iPhone go to Settings → Accessibility → Spoken Content → Voices, download one marked *Enhanced* or *Premium*, then choose it here. Whether Safari offers a downloaded voice to websites varies by iOS version.

## Yoga

In Breathe (classic layout) or **Practice → Yoga** (layouts A, C, E), the Explore/Practice tiles and the Start sheet.

- **Sessions:** *Surya Namaskar* (the 12 positions in the common sequence — Pranamasana, Hasta Uttanasana, Padahastasana, Ashwa Sanchalanasana, Dandasana, Ashtanga Namaskara, Bhujangasana, Parvatasana, then back — each with its mantra, Om Mitraya Namah … Om Bhaskaraya Namah, and its breath; rounds 2–24, alternating which leg steps back; pace 1, 2 or 3 breaths a position; mantras spoken and shown, shown only, or off), *Gentle morning stretch*, *Evening wind-down* (ends in Legs up the wall and Shavasana), *Chair yoga* (all seated), and **your own sequences** (*＋ Build your own sequence*: pick poses, breaths each, order; saved to your profile).
- **Guided screen:** a drawn figure of each pose (35 poses, a soft filled body on a mat; sided poses mirror for the left side). The figure glides from one pose into the next (about a second; poses seen from a different angle switch directly), and Cat–Cow moves continuously with your breath. With *Reduce motion* turned on in the phone's settings, poses switch without movement. English and Sanskrit names, the cue, a gentler option, a ring counting down breaths, a progress bar and time left, ⏮ ⏸ ⏭, the screen stays awake. A soft bowl marks each new pose and a higher one the change of side. Logged to History as *Yoga · …*.
- **Sound:** *Bowl sound* (built-in, an online bowl, or your own recording; shared with the guided meditations), *Background* (none, the app's drones and Indian music, online sounds such as tanpura or rain, or your music; pauses with the session and stops at the end), and for the phone voice *What it says*: full instructions, or short (pose name, side and the hold).
- **Settings:** Level *Gentle* (leaves out Plank and Chair pose outside Surya Namaskar, and offers the easier version of each pose) or *Stronger* (all poses, holds about 1.4× longer); one breath = 3–8 seconds; Voice: phone voice in English (full cues), हिन्दी (pose name, side and the hold, plus mantras), **my recordings** (record each pose's cue yourself under the session; pitch/speed/echo settings apply; ⬇ saves them), or off.
- **Safety:** the app can't see your posture. Move gently, never into pain, and skip what doesn't suit you; check with your doctor if you're pregnant or have high blood pressure or a back, neck or knee problem.

## Code structure

The app used to be one 620 KB `index.html`. It is now split by feature so each part can be read and changed on its own. There are still no build tools: the browser loads the files exactly as they are.

| File | What's in it |
|---|---|
| `index.html` | The page layout, your Client ID, and the list of files to load, in order |
| `css/app.css` | All styling, including the colour schemes |
| `js/core.js` | Small helpers used everywhere (`$`, `esc`, `store`, …), the link/number parsers, and the button/field registry (`onAct`, `onChange`) |
| `js/google.js` | Google sign-in and the service-worker hookup |
| `js/drive.js` | Drive API calls, reading the folder, `player-config.json`, item lookups |
| `js/player.js` | The video/audio player, queue, and keeping Drive streams moving |
| `js/views.js` | Drawing the screens: tabs, navigation styles, layouts, Today, Shelves, mini player |
| `js/breathe.js` | Each practice has its own small drawn icon (BR_ICONS). Breathing practices (incl. Hindi/Marathi voice); `brPart` draws one Practice tab |
| `js/affirmations.js` | Affirmation sets and sessions |
| `js/voice.js` | Your recordings: pitch, speed, echo, clean-up, saving as audio files (.wav / .zip) |
| `js/meditate.js` | Guided meditations: Anapana and Chakra, bija chant, bowls |
| `js/yoga.js` | The figure is illustrated (skin, hair in a bun, a top with short sleeves, leggings; far limbs a shade darker) and glides between poses (1.2 s, eased). Each sequence is a coloured card with a strip of its poses and a ▶ to start straight away. | Yoga: pose drawings, Surya Namaskar, sessions, the guided screen, your own sequences |
| `js/jap.js` | Jap Mala: all five counting ways, lifetime totals |
| `js/music.js` | Background music, Indian music made by the app, online sounds |
| `js/pjday.js` | Panchang for one day (tithi, nakshatra, yoga, karana, moon rashi, sun/moon times, Rahu kaal etc., Choghadiya, Bhadra, Panchak), where-I-live vs India, amānta month, samvat, family dates by tithi, planets and eclipses |
| `js/calview.js` | The Calendar tab: month with tithis, day panel, reminders (.ics), family dates, Upcoming with eclipses |
| `js/modern.js` | The Modern look (Settings → Appearance → Look): per-profile switch, tiles (pictures or colours), spacing, Play screen sections and order; Modern Play (hero, tiles, catalog shelf plus the full catalog), Playlists (hero, cover tiles, filters), Practice Today (ring, tiles with quick start, Start button) and the Me header above History (stats, month map, Journal); your own pictures; thumbnails at the start of Library and catalog rows (both looks, Settings → Appearance). Classic is untouched. Tests: `PT_MODERN=1 ./sync.sh` runs any test in Modern |
| `js/catimport.js` | Catalog ⋯ → Import sections from text: paste or open a .txt; # or a line ending in : starts a section; Part/Day/numbered lines; links or [12] library numbers; preview; adds without replacing, saved on the latest shared catalog |
| `js/sbtts.js` | Downloadable voices made on the phone, used by the subliminal maker and the Affirmations practice. **Kokoro** (Kokoro-82M, Apache-2.0; six English voices: Heart, Bella, Nicole, Emma, Michael, George): one download of about 90 MB for all six, run by kokoro-js (Apache-2.0) on Transformers.js, both loaded from jsDelivr at run time with their phonemizer; the model is kept by Transformers.js, the small voice files and library in `fp-voice`; spoken a touch slower (0.92) for calm; slower to make on iPhone. **Piper**: voice model from Hugging Face, ONNX Runtime Web from cdnjs, Piper phonemizer (espeak-ng, GPL-3) from jsDelivr, all loaded at run time and cached in 'fp-voice' (not bundled here). Lines spoken once and kept |
| `js/subliminal.js` | Practice › Subliminal: Quick mode (one screen: words with Record all, sound tiles, level, length, one Make button) and Advanced, the five-step maker (words, guided recorder or uploaded voice, sound bed and tones, mix with timeline and preview, make), saved tracks, replace or keep both on remake, the Subliminals shelf on Play and Library, streak |
| `js/sbaudio.js` | Subliminal audio engine: generated beds, your music looped, binaural/isochronic tones, voice layers (cleaned, sped up with pitch kept, deeper), envelopes, limiter; renders in 2-second blocks to AAC/Opus .m4a (WebCodecs + mp4-muxer) or WAV |
| `vendor/mp4-muxer.min.js` | mp4-muxer 5.2.2 (MIT, Vanilagy), loaded only when a track is made |
| `js/kundali.js` | Birth chart and daily reading: birth details (this phone only, per profile), lagna, grahas, nakshatra and pada, North Indian chart, Vimshottari dasha, Sade Sati and dhaiyya, Jupiter transit; the day panel's “Your day” from moon's house, tara, dasha and Saturn |
| `js/calsearch.js` | Calendar search: festivals and kinds of days (with spellings), tithi, nakshatra and yogas, eclipses, family dates, playlists, dates; muhurta days for griha pravesh, vehicle, travel, new work, property, naming |
| `vendor/astronomy.min.js` | Astronomy Engine by Don Cross (MIT licence, see the file's header): planets and eclipses. Fetched the first time the Calendar needs it, then kept offline |
| `js/gita.js` | Longer explanations: `gita/more/c<N>.json` (written for this app, English and Marathi, all 18 chapters, one file per chapter, fetched when a chapter is first shown and kept offline). Under each short meaning in the reader and the book, *Explanation* and *सविस्तर अर्थ* fold separately; the last choice for each is remembered. Flashcards stay short. Add a chapter by adding its file and its number to `GITA_MORE` (bump `GMORE_V` when a file changes). | Bhagavad Gita tab: flashcards, chapter reader (Sanskrit, transliteration, English, Marathi), bookmarks, verse of the day, read aloud. Text in `gita/gita.json`, fetched when first opened and kept offline |
| `js/ptabs.js` | The Practice page: tabs (Today, Jeevan Sutra, Affirmations, Jap Mala, Meditate, Yoga, Breathe, Sounds), Today's status and quick starts, swipe between tabs |
| `js/device.js` | Do Not Disturb and Focus reminders, lock-screen artwork, long-press menu |
| `js/journal-store.js` | Journal **security**: encryption, on-device storage, Face ID lock, private Google sync, copies |
| `js/journal.js` | Journal screens: the guided daily page, calendar, past entries |
| `js/translate.js` | Private on-device Marathi translation: models, the card, translating a day |
| `js/indictrans.js` | The IndicTrans2 engine (download, ONNX Runtime Web, word lists, decoding) |
| `js/settings.js` | Backup/restore, colour schemes, speed, lock-screen controls, resume |
| `js/offline.js` | Files on this device and offline copies of Drive files |
| `js/catalog.js` | The family catalog |
| `js/addlist.js` | Add videos from your list (paste a note of numbers, names and links), Copy as a list |
| `js/listentop.js` | Listen page: Continue / Right now / Today as small expandable tiles in one row (classic and Modern home). Tests set `window.PT_LTALL` to see every card open |
| `js/notepad.js` | 📝 Notepad view of the catalog: today's picks and hand marks per profile in `profile.np` (notepad-only), played ✓ read from History, plays through the catalog's own `ciplay` |
| `js/place.js` | Pick up on another device: Continue positions and the Resume list per profile in `profile.place` of the Drive config (newest wins, cleared entries too), sent with the history sync and pulled when the config is read. D-files stay on their device |
| `js/history.js` | History |
| `js/practice.js` | Right now, programs, reflection after a session |
| `js/smartpl.js` | Playlists: smart playlists (Favourites, Not heard yet, Most played, Played this week), ♥ favourites (profile.favs in the Drive config), length and last-played details, shuffle and repeat buttons |
| `js/sbseq.js` | Subliminal maker: the music list (several tracks one after another, drag to reorder, crossfades, start again or repeat the last); songs uploaded for lists stay on the phone (`submusicx_<id>`) |
| `js/pxall.js` | Practice: the ☰ All page (every practice with a short line and when you last used it), "new" marks on practices never opened (`pxseen`), and the it's-been-a-while card on Today (`pxnudge`) |
| `js/gcal.js` | Calendar tab: "Today's schedule" from Google Calendar (opened, today is an hour-by-hour timeline: events as blocks, side by side when they overlap, a line for now, free gaps of 15 min or more, and ▶ Practise now in the gap you're in; folded, it still shows what's on now or next and how soon, the next free time, all-day items and a strip of the day's busy times) (read-only, own permission, every calendar in your list including subscribed ones), with free time between events. Events are kept in memory only; needs the Google Calendar API enabled in the app's Google Cloud project |
| `js/playerlayout.js` | Player layouts, chosen per profile in Settings → Look → Player (`plyt`): **Full screen** (default, `F`: covers the screen while open, background tinted from the picture or the title, speed/words/sleep/♥/queue/More along the bottom, queue opens on the same screen, ⌄, swipe down or Escape minimises), **Calm** (`C`: on the Play page, tools in a drawer) and **Tools at hand** (`A`: four tools showing, the rest in a ⋯ sheet). Also the progress bar for audio and the top row. Every layout rearranges the same buttons. Tests set `window.PT_PLYT` |
| `js/calendar.js` | The calendar, repeats, playlist labels/colours, Upcoming |
| `js/events.js` | App-wide buttons and fields (sign-in, profiles, playlists, player controls, navigation), and the hand-off to each feature's own handlers |
| `js/app.js` | Start-up: opening the app, `#folder=`/`#play=` links, signing in, choosing a profile. Loads last |

**Each feature owns its buttons.** A feature's file ends with an `onAct({ … })` block listing what its buttons do, and `onChange(…)` blocks for its fields. To change what the Jap Mala's ⏸ does, for example, look at the end of `js/jap.js`; you don't need `events.js`. A new feature adds its own block the same way:
```js
onAct({
  mybutton: async (b, { e, a, n, i, p }) => { /* b = the button, p = the current profile */ },
});
onChange(async e => { if (e.target.id === 'myfield'){ /* … */ return true; } });   // true = handled
```

**Rules that keep it working**
- The files share one set of names, as they did when they were one file, so a name must be declared only once across all files. The check below catches a clash.
- Files load in the order listed in `index.html`. Code that *runs while loading* (not inside a function) may only use things from the same file or an earlier one. Code inside functions can use anything.
- **Adding a file:** add its `<script>` tag in `index.html` and its name to the `CODE` list in `sw.js`, in the same order.
- **Releasing a change:** change the `?v=` number on the tags in `index.html` (all of them, one find-and-replace). It makes phones fetch the new files together instead of mixing old and new.
- **Check before uploading:** `node t/structure.js` confirms that the files, the tags in `index.html` and the `sw.js` list agree, that every file parses, that no name is declared twice, and that every button's `data-act` has a handler. The browser tests in `t/` (Playwright) exercise the features; `t/sync.sh` copies the app into `t/site/` for them.

## Honest caveats

- **Not tested against real Google sign-in or Drive.** The page logic and parsers were checked here, but the Drive streaming path (service worker → Drive API) needs your Client ID to test. Try one Drive video and one YouTube video first, and tell me what you see.
- **Sign-in lasts about 1 hour.** That's Google's limit, and renewing it needs a tap because there's no server. Within the hour, leaving and coming back (even if the phone reloads the page) needs no sign-in. After the hour, the player still opens normally: the catalog, history, YouTube and files saved on the device all work, and a yellow bar offers a one-tap **Sign in**. Playing a Drive video or saving a change also signs in on that tap, and a Drive video resumes where it stopped.
- **The Drive scope is broad.** `drive` (full access) is used so every family member can save playlists to the shared config file. Narrower scopes don't allow that for files another person created. The token is only used by this page, in the browser.
- **Some YouTube videos won't play:** those with embedding disabled, age-restricted, or private. The app skips them with a message. Ads play unless the browser is signed in to YouTube Premium.
- **iPhone/iPad:** the first YouTube video in a queue may need a tap to start, because Safari limits autoplay. Drive streaming on Safari is the most likely place for surprises.
- **Two people saving at the exact same second:** each save re-reads the latest file first, so normal use is safe, but a true simultaneous save could lose one change.
- **Profiles are not passwords.** Anyone signed in can pick any profile.
- **Very large files:** Drive applies daily download limits per file. That's not an issue for family viewing, but heavy repeat play of one huge file could hit it.

Links work with or without `https://` (e.g. `youtu.be/…`, `drive.google.com/file/d/…`, `docs.google.com/file/d/…`, `/u/0/uc?id=…`, YouTube shorts/live/embed). Any line that isn't added is listed, open, in orange on the check screen — nothing is dropped silently. Pasting a list again never deletes or duplicates anything: videos already in the app are matched by their link and keep their place unless the list gives them a new number (two of your videos can swap numbers; playlists follow the video). A number held by a video that isn't in the list is never taken; that line gets the next free number and the check screen says so. To take a video added from a list out of the app, use ⋯ → ✕ Remove in the Library: it leaves every playlist and the Play page (a section left empty goes too); the file itself stays in Google Drive. Files that came from the synced Drive folder have no Remove — they'd come back on the next sync.

**Folder links in your list.** A line whose link is a Drive *folder* (`drive.google.com/drive/folders/…`) becomes a folder entry on the Play page, in the list's order: a heading with its number from the list (a label only), "Drive folder · N files", **▶ All N** and a show/hide toggle, then the files inside, each with ▶ and ＋ (queue). Files are in natural name order (Part 1, Part 2 … Part 10); one level of subfolders is included, grouped under the subfolder's name; shortcuts count as the file or folder they point to. The files get **no Library numbers**: they play from under the folder, so they can't go into playlists or be kept offline. Search on the Play page finds files inside folders. Pasting the list again refreshes the folder (new files appear, nothing is duplicated), and **Copy as a list** writes the folder line back with its link. A folder that's empty or can't be opened with your Google account is left out, with the reason, on the check screen.


## Foldable cards

In **History** and **Settings**, tap a card's title (or its ⌄ arrow) to fold it down to just the title; tap again to open it. Folded cards stay folded on this device until you open them. Controls inside a card work as before.


## When a Drive file plays in Google's own player

A Drive file plays in Google Drive's embedded player (not this app's) in two cases, and the note under the video says which:

- **The owner turned off downloads** for people the file is shared with. Drive then won't give the video to any other player. The note has a **How to fix** list: the owner ticks *"Viewers and commenters can see the option to download, print, and copy"* under Share → ⚙, or you keep your own copy (Make a copy) and use that.
- **It kept getting stuck** in this app's player, so the app switched it. **Use this app's player again** in the note switches back.

While Google's player is showing, the app's −15 / ▶ / +15, speed and loop buttons are hidden — they can't reach Google's player (browsers don't let one site control another's embedded player, and Drive's player has no remote controls). ⏮ / ⏭ and Stop stay. Google's player dims the picture while its own controls are showing; that's its design.

**Before a list starts.** If any files in it will open in Google's player, the app says which ones and why (downloads turned off by the owner, or set to Drive's player) before anything plays. Where Drive allows downloads it offers **⬇ Keep N offline, then start**: a copy kept on the device plays and moves on by itself. Files with downloads turned off can't be kept; asking the owner to allow downloads, or putting your own copy in the folder, is the way round. *Don't warn me again* swaps the question for a short note (Settings, next to Autoplay, turns it back on). Resuming a list and playing a single file never ask.

**History for these plays.** Google's player can't tell the app when a video ends, so the app counts the time it's on screen (the app open and in front, Google's player showing; time with the app in the background doesn't count). At 90% of the file's length the play is recorded as *✓ finished · by time in Drive's player*. It then counts as played today, for programs and for the calendar ✓, like any finished file. A shorter stay shows e.g. *6 min of 20 min on screen in Drive's player*. A pause inside Google's player can't be seen, so this is time on screen, not time watched. The length comes from Drive (videos only), so audio files in Google's player stay *opened in Drive's player*.


## YouTube channels

**Settings → YouTube channels**: paste a channel's link (`youtube.com/@name`, `youtube.com/channel/UC…`, or any video link from that channel) and tap **Add**. While online, the **Play page** shows a section per channel, after your own sections: **Videos** and **Shorts** tabs, newest first (the latest 50 of each), 10 at a time with **Show more**, each with ▶ and ＋ (queue). They play in the app's YouTube player and show up in History. Search on the Play page searches their titles too. Fold a channel like any section; ↻ checks for new videos (lists are otherwise kept on the device for an hour). Channels are shared by everyone using this library; reorder or remove them in Settings. Offline, the last list shows but can't play.

**New videos**: each profile sees a red count on the **Play** tab, **“3 new”** on the channel's section and a **NEW** tag on each video that came out since you last marked the channel seen (uploads from the last 2 days count when a channel is first added; nothing older than 14 days). A video stays new until you **play** it or tap **✓ Mark as seen** on the channel — scrolling past doesn't clear it. When the app opens (and about every 10 minutes while it's open) it checks for uploads; anything you haven't been told about yet brings up a **🔔 New on YouTube** banner with **▶ Watch** and **See all**. A home-screen web app can't put notifications on the lock screen without a server, so the banner shows when the app is open. Channel *posts* (community posts) can't be shown — YouTube doesn't make them available to apps.

Only public channel data is read: nothing about your YouTube account, and your subscriptions aren't involved. Shorts come from YouTube's own shorts list for the channel; if YouTube doesn't provide it, videos of 3 minutes or less are treated as shorts.

### One-time setup: a YouTube API key (about 5 minutes, free)

1. Open **console.cloud.google.com** and pick the **same project** as your Client ID.
2. **APIs & Services → Library** → search **YouTube Data API v3** → **Enable**.
3. **APIs & Services → Credentials → + Create credentials → API key**.
4. Click the new key and restrict it: **Application restrictions → Websites** → add `https://YOUR-NAME.github.io/*` — your site's address up to `.io`, then `/*` (if you get *403 permission denied*, this is the usual cause; for a quick test set Application restrictions to **None**); **API restrictions → Restrict key → YouTube Data API v3**. **Save**.
5. Paste the key into `index.html`: `const YT_API_KEY = '…';` (next to the Client ID). *(Your key and Client ID are already filled in in the copy you received.)*

The key is visible in the page, which is normal for this kind of key; the website restriction stops other sites using it. YouTube gives each key a free daily allowance (10,000 units); one channel refresh uses about 4, so it won't run out in normal use. Without a key, the rest of the app works as before and the channel sections say a key is needed.


## Mini player and Picture in Picture

- **Minimise**: in calm view tap **⌄** (top left), or tap **⌄ Minimise** in the player's tools. The player folds away and the video keeps playing in a **floating window**, with the now-playing bar (⏯ ⏭) at the bottom. The window also appears when you scroll past the player.
- **Move it**: drag the window anywhere; let go and it snaps to the nearest corner, and stays there next time.
- **Tap the window** (or ⤢, or the bar) to open the player again. **✕** hides the picture for this file; it keeps playing, and the picture comes back for the next file.
- Works for your own files, Drive files (including Google's player) and YouTube. YouTube's window is a bit taller (200 px) because YouTube requires its player to be at least 200 × 200 px. Audio files have no window — just the bar. The video isn't reloaded when it shrinks or grows, so it never restarts.
- **Picture in Picture — iPhone home-screen app:** iOS doesn't allow Picture in Picture in apps opened from the home-screen icon, only in Safari. The app checks this: in the home-screen app the ⧉ button doesn't appear and Settings explains; open the site in Safari to use it.
- **Picture in Picture** (the ⧉ button in the player's tools and on the window): your own and Drive videos played by this app's player can float as the phone's own video window, which stays on screen even outside the app. Not available for YouTube or Google's Drive player. Support depends on the phone and iOS version, especially in the home-screen app. **Float when I leave the app** (Settings → Playlists, on by default, this device): if one of your videos is playing when you go to the home screen or another app, the app asks the phone to keep it floating. Some phones honour this, some don't — if not, it simply pauses as before. Quitting the app (swiping it away) always stops it, as with YouTube.


### My YouTube (optional, per profile)

Settings → YouTube channels → **Connect my YouTube**. A separate, read-only YouTube sign-in (only asked when you tap Connect; Drive sign-in is unchanged). Then the Play page gets a **My YouTube** section: **Playlists** (open one to see its videos, ▶ Play all, ▶ / ＋ each), **Liked** videos, and **Subscriptions** (＋ Show on the Play page turns one into a channel section for everyone). Lists are kept on the device; the sign-in lasts about an hour and ↻ signs in again when needed. **Disconnect** in Settings removes it from this device. Watch Later and watch history can't be shown — YouTube doesn't give them to apps. Private videos are skipped.

Before connecting: Google will warn that the app isn't verified (it's your own) — **Advanced → Go to …** continues. Only Google accounts listed as **test users** (Google Cloud → OAuth consent screen → Test users) can connect.


## Reordering: drag and drop

Everything you can reorder uses the **⠿ grip**: press and drag it up or down (touch or mouse); on a keyboard, focus the grip and use ↑ / ↓. Where it appears: playlist editor and the queue (as before), the Play page in **Edit catalog** — whole sections (fold them first to drag them easily; the grip stays on folded sections) and the entries inside a section — **YouTube channels** in Settings, and the steps of a custom **yoga** sequence. While a search or filter is active on the Play page, the grips are hidden (the order would be ambiguous).


## Jeevan Sutra · जीवन सूत्र (principles to live by)

**Practice → Jeevan Sutra** (or the small card at the top of the Breathe page, or **See all** on the card). Your own list of points in sections, in **English and Marathi** — switch between *Both · English · मराठी*. It starts with your 11:11 list: *Things to remember*, *Remember*, *The six inner enemies (षड्रिपू)* and *Stop (बंद)*.

- **When you open the app** (and when you come back after 20+ minutes away) a card shows one point from a **shuffled deck** — every point once per round (★ points twice), reshuffled each round. Swipe or ‹ › for more, **See all** for the whole list, **Got it** to close. It doesn't pop up while something is playing. Turn it off with the switch at the top of Jeevan Sutra.
- **▶ As cards** steps through every point in order, **🔀 Shuffle** in a random order; tap any point in the list to open it as a card.
- **✎ Edit**: change any line (English and Marathi each optional), ☆ to star, ⠿ to drag, ✕ to delete, **＋ Add a point**, **＋ Add a section**, rename sections, choose which sections can appear on the opening card, and **All on one card** to show a whole section together on one card (the six inner enemies start that way). Nothing changes until **Save**; **Cancel** discards. **Marathi**: when you change an English heading or point, its Marathi is filled in by the translator on this phone (IndicTrans2 — the journal's translator; nothing is sent anywhere), marked *check* so you can read it over; ↻ translates a line again, and a Marathi line you type yourself is never overwritten. The translator is a one-time download (about 300 MB) — the editor offers it if it isn't on the phone yet. *Start again from my original list* restores the 11:11 list.
- Each profile has its own list (every existing profile starts with the 11:11 list). It's saved with the profile in your Drive, so it's the same on every device.


## Sleep timer

The 🌙 button in the player's tools: stop after **10 / 20 / 30 / 45 min, 1 h, 1½ h**, at the **end of this file**, or at the **end of the playlist**. The button shows what's left (e.g. *18m*). With minutes, the sound fades over the last 30 seconds where the phone allows it (iPhones don't let pages change a video's volume, so there it simply pauses). Stopping playback clears the timer. Works for your files, Drive and YouTube.

## Silent sitting

Practice → **Meditations → 🪷 Silent sitting**: a meditation timer with no guidance. Choose **5–60 min** and an **interval bell** (none, or every 1 / 2 / 5 / 10 / 15 minutes — exactly on time, with any leftover in the last stretch). A bowl starts it, the interval bells ring softly, and three bowls end it. Bowl sound and background are under *Bowl and background*. Uses the same full-screen view as the guided meditations (pause / end), keeps the screen on, and counts in History and your breathing streak.


## Mantra words

- **Jap Mala** now shows each built-in mantra's **meaning** (English and Marathi) under the Devanagari and English letters. Turn it off with *Show the meaning while chanting* in Jap settings. Your own mantras can have a meaning too (the new field when adding one).
- **📜 Words** in the player's tools: a panel under the video (also in calm view) with the words of whatever is playing. **✎ Add the words** — type or paste anything (Devanagari, English letters, meaning), or *Fill from a mantra*. **A− / A+** change the size. Words are saved per file (by its link) for everyone using this library, on every device; each file shows its own.


## Goals and the month view (History)

The top of **History** now has:
- **This week**: a **weekly goal** (*practise on N days a week*, per profile, synced) with a progress ring, the days of this week ticked (Sunday to Saturday, like the Calendar), minutes this week, and **one streak across every practice** — listening, meditation, breathing, yoga, jap and affirmations — with your best streak. If you haven't practised yet today, it reminds you to keep the streak.
- **Month**: a calendar of the month (‹ › to go back), each day shaded by how long you practised (under 10 min, 10–30, 30–60, an hour or more) with a colour dot for each kind of practice, totals per kind, and the month's days and time. Tap a day to jump to it in the list below.


## Hindu calendar days (Calendar)

The Calendar shows Hindu calendar days: a small icon on each day (festival names in gold), the full names in the day panel and in **Upcoming**, and a **🪔 Hindu calendar · month** list under the calendar. **Choose what to show**: Ekadashi (with each one's name), Purnima & Amavasya, Sankashti & Vinayaki Chaturthi, Pradosh & Shivratri, Festivals (Gudi Padwa, Ram Navami, Hanuman Jayanti, Akshaya Tritiya, Vat Purnima, Guru Purnima, Nag Panchami, Narali Purnima, Janmashtami/Gopalkala, Ganesh Chaturthi, Anant Chaturdashi, Ghatasthapana, Dasara, Kojagiri, the Diwali days, Tulsi Vivah, Tripuri Purnima, Datta Jayanti, Makar Sankranti, Vasant Panchami, Mahashivratri, Holi/Dhulivandan, Rang Panchami), Shri Swami Samarth days (Prakat Din, Punyatithi) and Sankranti; names in English, मराठी or both; and the place the dates are calculated for (**Mumbai — like Kalnirnay**, Pune, Delhi, US East/Central/West, London). Per profile.

**How**: Kalnirnay doesn't publish its dates for apps, so the app calculates them on the phone — sun and moon positions (accurate to a few minutes for tithi times), Lahiri ayanamsa, the Marathi amānta months (adhik months included, no festivals in them), and the traditional time for each day: sunrise for most, midday for Ganesh Chaturthi and Ram Navami, afternoon for Dasara and Bhau Beej, evening for Diwali, Holi and Pradosh, midnight for Janmashtami, Kojagiri and Shivratri, moonrise for Sankashti. No internet, nothing sent anywhere; each year is calculated once and kept on the phone. Checked against 32 known Mumbai dates for 2025–26: 30 match; the other two (Lakshmi Pujan 2025, Holi 2026) are years when almanacs themselves disagreed. When a tithi is borderline, a day can differ from Kalnirnay, which follows its own conventions.

## Free music for the Subliminal maker
"Get free music" downloads calm pieces by Kevin MacLeod (incompetech.com, Creative Commons Attribution 4.0) from Wikimedia Commons, only when you tap ⬇ Get, and keeps them on that phone (IndexedDB `gmusic_<id>`). The credit is shown with each piece; if you share a track you made with one, include the credit. If a download fails, the app opens the piece's Commons page so you can download it and use Upload music. The maker's built-in sounds (Warm pads, Soft keys, 432 Hz, 528 Hz, Forest birds, Night crickets and the rest) are generated on the phone: no files, no internet.
