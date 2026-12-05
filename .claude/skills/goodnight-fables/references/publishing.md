# Publishing

## The 8½-minute tail

- **Why:** the owner wants every film past 8:00 so YouTube allows mid-roll ad breaks. The extra time is a calm,
  music-only ending over the sleeping scene, which also suits viewers falling asleep.
- **New fables:** the whisper line's `pause` sets the total to about 510 s (pause = 510 − 6 − whisper end).
- **Upgrading an existing film without re-rendering everything:**
  1. Set the `duration` in `build/<name>/timeline.json` (and the whisper `pause` in `script.json`).
  2. Make the end text drift away (see the staging brief).
  3. Check stills in the tail.
  4. Render only the changed range:
     `render.js <name> --video --fps 30 --blur 5 --workers 4 --from <t> --to <dur> --out build/<name>/tail.mp4`
  5. Re-encode the head (`ffmpeg -i video.mp4 -t <t> ... head.mp4`).
  6. Concat head and tail.
  7. Delete `music.wav`, re-make the violin and re-mix.

## Monetisation facts (tell the owner honestly)

- Ads need the YouTube Partner Program: 1,000 subscribers, plus either 4,000 public watch hours in 12 months or
  10M Shorts views in 90 days.
- Mid-roll breaks need videos of 8+ minutes. Videos marked "Made for kids" get only non-personalised (contextual)
  ads, and comments, the mini-player and notifications are disabled. Check in Studio whether mid-rolls are offered
  on made-for-kids videos; this hasn't been confirmed.

## Short (YouTube Shorts / reels)

- Format: a best-moment teaser, about 45–60 s, vertical 1080x1920. It uses the film's own sound, so it costs no voice credits.
- **Build:**
  1. Write `fables/<name>/short.json` with the title lines and 4–6 segments: `{from, to, x:[[t, centreX],...]}`, where
     `centreX` is the action centre in the 1920-wide film.
     - Choose a hook first (something funny or surprising), then the problem, the turning point, the happy ending,
       and a warm final line.
     - Pick `centreX` from caption-free stills
       (`render.js <name> --stills a,b,c --nocaptions`); the crop window is 900 px wide.
  2. Run `python3 tools/short.py <name>`. It renders the moments without captions, puts them on a paper page with
     the title, burns in vertical captions, and adds the end card "Watch the full story on The Goodnight Fables".
     Use `--compose` to re-assemble without re-rendering.
  3. Check a frame strip. The bottom paper band is left empty on purpose, because YouTube's UI covers it.
- **Upload:**
  - Title: `<Title> 🦁🐭 A Gentle Bedtime Story #shorts`.
  - Made for kids: Yes.
  - Related video: the full film.

## Thumbnail (1280x720)

- Pick a warm, caption-free frame where both main characters read clearly and look happy, between lines. If a
  caption ghost shows, crop it out or re-render the still with `--nocaptions`.
- Brighten it a little (×1.12) and add a dark soft vignette on the title side.
- Title in IM Fell English italic (`engine/fonts/ttf/fell-italic.ttf`), cream with a thin brown stroke and a soft
  shadow, plus a small gold "a bedtime story".
- Keep the bottom-right corner clear, because YouTube's duration badge sits there.

## Channel

- **Name:** The Goodnight Fables (@TheGoodnightFables).
- **Art:** in `output/channel/` (poster, banner, profile), made by `tools/channel-art.sh`.
- **Channel description:**

```
Gentle bedtime stories for little ones. 🌙

The Goodnight Fables brings Aesop's timeless fables to life in soft, hand-painted watercolour, with a warm, calm narrator, quiet music, and a whispered goodnight at the end of every story.

Each fable carries a small, kind lesson about friendship, patience, honesty and courage, told slowly and softly so your child can drift off to sleep.

✨ Calm and never scary
✨ Captions on every story
✨ New fables and longer bedtime compilations

Dim the lights, snuggle in, and let's begin.
Goodnight, little one. Sweet dreams.
```

## Video description template

```
<Title> | A Gentle Bedtime Story <emoji>

<Two or three warm sentences of the story's hook, without spoiling the ending entirely.>

A calm, cosy retelling of Aesop's classic fable about <lesson>.

🌙 Soft watercolour animation
🌙 Gentle narration and quiet music
🌙 Captions included

Perfect for bedtime, quiet time, or winding down after a busy day.

Goodnight, little one. Sweet dreams.

#bedtimestories #aesopsfables #storiesforkids #sleepstories #<thetitle>
```

## Upload checklist

1. Upload the full-quality mp4 (not the small one).
2. Add the title, the description (template above) and the thumbnail.
3. Set Made for kids to **Yes**.
4. Under Subtitles → English, upload the `.srt`.
5. Add the video to a playlist (for example "Bedtime Fables").
6. Post the Short the same day or the next, with Related video set to the full film.
