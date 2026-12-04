# The Preethi Corner

A small, phone-first notebook site. It has no dependencies, no trackers and no external requests, and it isn't published anywhere.

## Run it (Node 18+)

```bash
npm run setup      # creates the git-ignored private/ folder (safe to re-run)
npm run preview    # http://localhost:4173, no password, this computer only
```

## The one file to edit

`private/content.js` holds every word, plus the caption, alt text and crop for each photo. It's git-ignored.

- **Your real memory:** fill in `letter.oneRealMemory`. If you leave it as `""`, the paragraph doesn't appear at all.
- **Photo crop:** `focus: "50% 20%"` keeps the top of the photo (faces). The values are X% then Y%.
- **Caption:** set `caption: ""` for no caption.

## Assets

Folder: `private/assets/` (git-ignored). Anything missing is hidden, and no empty frames are shown.

| File | Where it appears |
|---|---|
| `PHOTO_01_EARLY_TOGETHER.jpg` | taped beside the note on page 1 |
| `PHOTO_02_CANDID.jpg` | snapshot on page 2 |
| `PHOTO_03_LITTLE_THING.jpg` | overlapping snapshot on page 2 |
| `PHOTO_04_CORNER.jpg` | framed on the room's wall once the heater is on (otherwise a pencil lily) |
| `PHOTO_05_RECENT_FAVORITE.jpg` | above the letter |
| `VOICE_01_MWAH.m4a` | "One more thing, sweets" button after the signature; plays only on tap |

Run `npm run check` after adding files. It tells you what will show, what will be hidden, and flags HEIC files, oversized images and missing alt text.

## Test the recipient view (real access protection)

1. Put a passphrase in `private/access.json` (for example, something only she'd know). The `hint` is optional. Capitalization and punctuation are ignored when matching.
2. Run `npm test`. It starts a locked server and proves the following: the page, script, content file, photos and audio all stay locked before login; wrong and forged attempts are refused; guessing is rate-limited; secrets and path tricks return 404; and the lock screen never mentions her name, your name or the dates.
3. Run `npm run recipient` and open http://localhost:8080 to go through the lock screen yourself.
4. Run `npm run recipient:wifi` to try it on your own iPhone. Open `http://<your-laptop-ip>:8080` on the same Wi-Fi.
   Visiting `/lock` signs a device out.

The passphrase is checked on the server. Unlocking sets a signed, HttpOnly cookie that lasts 45 days, and changing the passphrase signs everyone out. The only public files are the neutral `share.png` and `icon.png`.

## Put it online with Vercel (your laptop doesn't need to stay on)

You do this once, from your Mac. The passphrase is checked on Vercel's servers on every
request, and the photos are uploaded straight to Vercel: they never go to GitHub.

1. Install Node from https://nodejs.org (the LTS version) if `node -v` doesn't work in Terminal.
2. In Terminal, go into this folder:
   ```bash
   cd ~/Downloads/preethi-corner
   ```
3. Set the passphrase and hint in `private/access.json`.
4. Build once with a placeholder address:
   ```bash
   node scripts/build-vercel.js https://a-little-notebook.vercel.app
   ```
5. Deploy. The first time, it opens your browser to sign in to Vercel. Accept the defaults it asks
   about, and name the project `a-little-notebook` (a neutral name: it shows in the link).
   ```bash
   cd .vercel-deploy && npx vercel@68.6.0 deploy --prod
   ```
6. It prints a `Production` address ending in `.vercel.app`. If it differs from the one in step 4,
   build again with that address and deploy again, so the iMessage preview image works:
   ```bash
   cd .. && node scripts/build-vercel.js https://THE-ADDRESS-IT-PRINTED.vercel.app && cd .vercel-deploy && npx vercel@68.6.0 deploy --prod
   ```
   (Keep the `.vercel` folder it creates inside `.vercel-deploy`, or move it back after rebuilding, so it
   deploys to the same project. If it asks to link to an existing project, choose `a-little-notebook`.)
7. Open the address in a private window: you should see only the lock. Type the passphrase to check it.

To change anything later (a caption, a photo, the passphrase), edit the files, then repeat step 6.
Changing the passphrase signs everyone out.

## Run it from your laptop instead (laptop must stay on)

Any host that runs Node works. The simplest route is to keep it on your laptop and run a tunnel:

```bash
TRUST_PROXY=1 npm run recipient
```

```bash
cloudflared tunnel --url http://localhost:8080
```

With `TRUST_PROXY=1`, cookies are marked Secure over HTTPS and rate limiting uses her real IP. Set `PUBLIC_URL=https://…` if the share image doesn't appear in the preview. The link preview shows only "A little notebook" and plain dotted paper.

## Privacy

- `.gitignore` excludes all of `private/`: the copy, photos, audio, passphrase and session key.
- `content.example.js` is the placeholder version that is safe to commit.
- The pages send `noindex`, `no-referrer` and a strict Content-Security-Policy, and the fonts are self-hosted. Caveat is used under the OFL license.
