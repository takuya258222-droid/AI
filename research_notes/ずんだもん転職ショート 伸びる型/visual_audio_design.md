# Visual & Audio Design for Vertical Japanese Explainer Shorts (1080x1920)

Research date: 2026-12-01. Evidence-strength labels: **[A]** official platform/standard doc; **[B]** reputable trade/Japanese production article from 2025–2026 with stated sources; **[C]** third-party tool or blog, no primary source; **[D]** my own inference or something no source covers.

## Q1. UI safe zones for YouTube Shorts and TikTok at 1080x1920

### Takeaway
Neither YouTube nor TikTok publishes an official pixel safe zone for organic posts. Google publishes a 1080x1920 safe-zone diagram for vertical ads, which also serve on Shorts. Third-party numbers disagree a lot, so the conservative choice is to use the union of the strictest values: about 290px clear at the top, 670px at the bottom, 190px on the right and 60px on the left for anything critical. Purely decorative elements can bleed into those margins.

### Cited Findings
- [A] Google Ads Help, "Use square and vertical video": the recommended vertical resolution is 1080x1920, and the page shows a diagram "with pixel measurements around a red rectangle marked 'Safe Zone'". It says to keep "logo, product, supers" inside the red area. Vertical ads may appear "in-stream, in-feed and YouTube Shorts". The page text gives no margin values; they appear only in the image. — [Google Ads Help 9128498](https://support.google.com/google-ads/answer/9128498?hl=en)
- [C] Values read off that Google diagram by template sites: about **288px top, 672px bottom, 192px right, 48px left**, which leaves a usable box of roughly 840x960px from x=48 to x=888 and y=288 to y=960. Several template sites attribute these numbers to Google's diagram. — [aicarousels checker](https://www.aicarousels.com/free-tools/youtube-safe-zone-checker), [filmscribe template](https://filmscribe.ai/en/tools/youtube-shorts-safe-zone), [creamate](https://creamate.ai/en/tools/youtube-shorts-safe-zone)
- [C] Other sites give smaller organic-Shorts margins: about 154 top, 461 bottom, 173 right, 65 left ("2026"), or about 160 top, 320 bottom, 150 right. One recommends about 380 top and bottom, 60 left, 120 right. These values conflict and none comes from a primary source. — [markstudios](https://www.markstudios.com/tools/youtube-shorts-safe-zone), [socialync](https://www.socialync.io/tools/safe-zones/youtube-shorts), [reelsafezone](https://reelsafezone.com/)
- [A] Google's universal safe-zone PDF says to use the same vertical safe area for TV, desktop and tablet, warns that "there are no guarantees" some elements won't be cut off on some devices, and offers transparent overlay PNGs. — [universalsafezones-youtube.pdf](https://services.google.com/fh/files/misc/universalsafezones-youtube.pdf)
- [A] Shorts ads guide: horizontal assets are served "with blurred top and bottoms" in the Shorts experience. — [Your guide to YouTube Shorts ads](https://support.google.com/google-ads/answer/16041697?hl=en)
- [C] TikTok publishes no official pixel safe zone. Ignite Social Media gives **108 top, 320 bottom, 60 left, 120 right**. Socialync says 240 top. Zeely adds 250–300px at the bottom for caption and CTA, and ads need extra bottom room for the CTA button. — [Ignite Social Media](https://www.ignitesocialmedia.com/content-creation/what-are-the-safe-zones-for-tiktoks-and-instagram-reels/), [socialync TikTok](https://www.socialync.io/tools/safe-zones/tiktok), [manypixels TikTok specs 2026](https://www.manypixels.co/blog/social-media-design/tiktok-ad-specs)
- [C] Canadian Tire's corporate design system, a reference rather than a platform spec: 48px side margins, 984px-wide graphic-safe area, and a **896x1264 type-safe area starting 260px from the top**, centered. — [Canadian Tire motion margins](https://brand-qa2.canadiantire.ca/en/ctr/design-system/omni-channel/motion/margins-and-safe-space.html)
- [B] A Japanese article (2026-08) says the right side holds the like, comment and share icon column and the bottom holds the title and sound UI. It recommends fixing テロップ in a **center-to-slightly-upper band**, in the same position in every video, and checking on a real device because UI varies by version. — [doga-run (2026-08-11)](https://doga-run.com/blog/posts/shorts-telop-readable-consistency/)

### Inferences
- [D] Suggested code constants for a two-platform layout:
  - `SAFE = {top: 290, bottom: 1920-670=1250 for critical text, left: 60, right: 1080-190=890}`.
  - Allow secondary elements such as character bodies and the score gauge down to about y=1450, which is clear of TikTok's 320px bottom band but inside YouTube's stricter ad band.
  - Keep quiz options and captions within x 60–890.
- [D] The right 190px column, the like and comment buttons, is the most frequent collision for quiz-option boxes. Shift option boxes left (for example x 60–880) rather than centering them on 540.
- [D] Keep the top 150–290px free of key text. Put the channel or series logo there only if losing it is acceptable.

### Gaps
- No official 2025–2026 YouTube or TikTok document gives organic-feed pixel margins. The 288/672/192/48 values are read from an image, so they are [C], derived from [A].
- Shorts now allows up to 3 minutes (from 2024). Whether longer Shorts show a different UI, such as a visible progress bar, was not verified.

## Q2. Japanese caption/テロップ design for phones

### Takeaway
Converging guidance for 1080-wide vertical video:
- Body テロップ at about **60–75px (default 65px)**, weight ≥700, sans/gothic.
- **8–13 full-width characters per line, max 2 lines**, about 15–25 characters per screen.
- White text with a **dark outline of 2–4px or more (about 5–10% of font size)**, or a semi-transparent black 座布団 at 50–70% opacity.
- One emphasis color, usually yellow.
- Fonts: Noto Sans JP / 源ノ角ゴシック (OFL), M PLUS 1 / Rounded, and similar.

### Cited Findings
- [B] Body テロップ on 1080x1920: **60–75px, start at 65px** (about 3–4% of frame height); weight **700+**; about **10 characters per line**; **max 2 lines**, split at a meaning boundary rather than shrinking text. Base color white with a dark outline, emphasis limited to one color such as yellow. — [doga-run (2026-08-11)](https://doga-run.com/blog/posts/shorts-telop-readable-consistency/)
- [B] Netflix Japanese Timed Text Style Guide, as quoted:
  - Horizontal lines: **max 13 full-width characters, max 2 lines, reading speed ≤4 characters/second** (SDH 16 characters/line, 7 characters/sec).
  - The article itself recommends **8–10 characters per line for vertical shorts**.
  - Outline 2–4px; 座布団 semi-transparent black at **50–70% opacity**.
  - Color combinations: white+black outline, black+white outline, yellow+black outline for emphasis, white on a semi-transparent 座布団.
  - Contrast ≥4.5:1 (WCAG 2.1), ≥3:1 for large text.
  - Display time at 4 characters/sec: 8 characters = 2.0s, 13 characters about 3.3s, 20 characters = 5.0s.
  - Gothic Medium–Bold, max 2 fonts per video.
  - Published 2026-06-27, updated 2026-10-20. — [0120.co.jp テロップの色・文字数ルール](https://0120.co.jp/blog/video-125/)
- [C] Other blogs give a main テロップ size of 56–72px, and an outline of 5–10% of font size. — summary of the search results incl. [video-knowledge.com](https://video-knowledge.com/character_size_time_timing/), [bopeblog](https://bopeblog.com/telop-design-youtube-font-layout-guide/)
- [B] Font list for vertical テロップ, published 2026-05-16 and updated 2026-10-20. All are free; the article claims commercial use is OK except where marked △.
  - Noto Sans CJK JP / Noto Sans JP and 源ノ角ゴシック: **SIL OFL 1.1**.
  - M PLUS 1 and M PLUS Rounded 1c (100–900), Kosugi Maru, マキナス Squared 4, コーポレート・ロゴ (Bold), DotGothic16.
  - しねきゃぷしょん and ラノベPOP: △, check terms.
  - Size "8–12% of screen width" (about 86–130px; likely meant for headline or emphasis テロップ). Weight ≥700; 15–25 characters per screen.
  - For YouTube Shorts, readability first with Bold 700, e.g. Noto Sans CJK Bold. — [0120.co.jp 縦動画用テロップフォント10選](https://0120.co.jp/blog/video-82/)
- [A] TikTok official performance-ad best practices (updated June 2025): use captions or text overlays for context, "5–10 words per second" when using text, and put the content proposition in the first few seconds. — [TikTok Ads Help: Creative best practices](https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en)

### Inferences
- [D] Implementation preset for a ずんだもん-style quiz short:
  - Captions: Noto Sans JP Black/ExtraBold (900/800) at **64–72px**, white fill with a **black outer stroke of 6–8px**. That is about 10% of size; a heavier stroke than 2–4px is typical for 縁取り多重 styles, though the source numbers say 2–4px.
  - Optional second outer stroke in the speaker's color (ずんだもん green or partner color) at 12–14px total. This is the 縁取り多重 look.
  - Max 2 lines × 12 characters.
  - Question/headline テロップ at **90–110px**, consistent with the "8–12% width" figure.
  - Quiz options at about 56–64px in boxes. Emphasis words in yellow (#FFE600-ish).
- [D] Popular 2025–2026 styles such as 縁取り多重, 座布団 and speaker-color coding were not documented with numbers in the sources fetched. The style names are standard Japanese editing vocabulary, but I found no trend data.

### Gaps
- No platform-official Japanese caption spec exists. The numbers are from Japanese production blogs, [B]/[C].
- The 2–4px outline figure seems thin for 65px text and probably assumes smaller sizes. It is unverified.

## Q3. Backgrounds, palettes, and visual-change frequency

### Takeaway
I found no rigorous 2025–2026 evidence on background type (solid vs gradient vs footage) or ideal cut frequency for Shorts. The only official signal is TikTok's advice to front-load the message and keep text paced at 5–10 words/sec. Treat the background and motion guidance below as design inference.

### Cited Findings
- [A] TikTok: deliver the key message in the first few seconds; use text overlays for context; pace text at 5–10 words/sec. — [TikTok Ads Help](https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en)
- [C] Third-party guidance: one text overlay per shot rather than stacking; caption lines of 3–7 words shown 1–3 s; keep the hook headline on screen at least 3 s. Statistics such as "63% of top-CTR videos show the key message in 3 s" are attributed to TikTok's ad guides only second-hand and are unverified. — [nestscale](https://nestscale.com/blog/tiktok-creative-practices.html), [opus.pro captions](https://www.opus.pro/blog/tiktok-caption-subtitle-best-practices), [opus.pro first 3 seconds](https://www.opus.pro/blog/viral-tiktoks-first-3-seconds-2026)
- [A] Google: adding vertical assets raised Shorts VTR by over 40% and conversions by over 35% (internal, 2024). This supports full-frame 9:16 design, not letterboxing. — [Google Ads Help 9128498](https://support.google.com/google-ads/answer/9128498?hl=en)

### Inferences
- [D] For a text-heavy quiz:
  - Use a **simple, low-detail background**: a solid color or soft gradient, or a heavily blurred photo with a dark scrim of about 40–60% black.
  - Readable white-outlined テロップ then holds a WCAG contrast of at least 4.5:1 everywhere.
  - Busy footage behind dense Japanese text works against readability.
- [D] Assumptions to A/B test, not sourced facts:
  - Change something visual every **2–4 s**: a new テロップ, character expression swap, small 105–110% zoom punch, or option highlight. Visual monotony is the usual retention drop.
  - Avoid full-screen flashes more often than about every 5 s.
  - Respect photosensitivity limits: no more than 3 flashes per second (WCAG 2.3.1).
- [D] Feed stand-out: saturated accent colors (green, yellow, magenta) on a darker or neutral base help separate the frame from surrounding videos.

### Gaps
- No primary data found on solid vs gradient vs footage backgrounds, dark vs bright, or optimal cut frequency for Shorts in 2025–2026.

## Q4. Character presentation (VTuber/ずんだもん style)

### Takeaway
The sources reviewed give only workflow-level guidance: VOICEVOX for voice, a separate editor such as YMM4 for 立ち絵, 口パク, blinking and subtitles, and the effort of switching 表情差分. They give no layout numbers. Character usage requires following the VOICEVOX and character terms, including credit.

### Cited Findings
- [B] A 2026 guide: VOICEVOX generates the voice, editing happens in another tool, and 立ち絵 assets are required to show ずんだもん. — [vip-jikkyo ずんだもん動画ガイド](https://vip-jikkyo.net/zundamon-video-guide)
- [B] A YMM4 guide covers voice generation, **口パク (lip-sync), 瞬き (blinking)** and subtitle display. If 口パク fails, check the layer settings. — [vip-jikkyo YMM4 口パク・瞬き](https://vip-jikkyo.net/ymm4-lip-sync-blink)
- [C] Choosing expressions by hand per line and swapping 立ち絵 later are noted as large time costs, which argues for automation. — [Scrapbox: Character Animator](https://scrapbox.io/motoso/Character_Animator%E3%81%A7%E7%AB%8B%E3%81%A1%E7%B5%B5%E3%82%92%E5%85%A5%E3%82%8C%E3%82%8B%E3%82%88%E3%82%8A%E6%97%A9%E3%81%8F%E3%82%AD%E3%83%A3%E3%83%A9%E3%82%AF%E3%82%BF%E3%83%BC%E3%81%AE%E5%8B%95%E3%81%8D%E3%82%92%E3%81%A4%E3%81%91%E3%81%9F%E3%81%84)
- [B] VOICEVOX ずんだもん voice: commercial and non-commercial use is allowed, a **credit such as "VOICEVOX:ずんだもん"** is required (for video, in the description or on screen), and the common voice terms must also be followed. — [crystal-method VOICEVOX 商用](https://crystal-method.com/blog/voicevox-commercial/), [weel.co.jp](https://weel.co.jp/media/innovator/voicevox)

### Inferences
- [D] Layout suggestion for 2 characters plus quiz:
  - Place characters in the **lower third** (y about 1150–1650), each about 380–450px tall, at left and right (x centers about 230 and 700). Keep the right character's head left of x≈890 to avoid the button column.
  - The quiz and question take the middle band (y 300–1100).
  - Captions sit just above the characters (y about 1000–1150), or in a fixed band.
- [D] Highlight the speaking character: scale it to 1.05, give it full opacity, and dim the other to about 70%.
- [D] Use 3–5 expression variants (normal, happy, surprised, troubled, smug) mapped by script tags. Do mouth open/close lip-sync from TTS amplitude (RMS threshold) at 2–3 mouth states, and blink every 3–5 s.
- [D] Reaction effects: on correct and wrong answers, use a small vertical bounce (8–15px over 150ms) and stamp-style emoji or effect graphics.

### Gaps
- No quantitative sources on character size or position in successful ずんだもん shorts. A frame analysis of top-performing channels would be needed.
- The zunko.jp character-image (立ち絵) terms were not fetched. The 立ち絵 artist's license is separate from the VOICEVOX voice license and must be checked per asset.

## Q5. Audio: TTS speed, loudness, SFX, BGM sources

### Takeaway
- Loudness: master to about **-14 LUFS integrated, ≤ -1 dBTP**. YouTube's normalization reference is well documented at about -14 LUFS. TikTok has no published target.
- Balance: keep BGM about **20–25 dB below the voice**, with ducking.
- BGM: DOVA-SYNDROME was **renamed OpenTracks on 2026-09-15**. Its license allows commercial and monetized UGC use as background, credit in principle not required, Content ID registration prohibited. YouTube Audio Library tracks are restricted to YouTube; CC-BY tracks need a credit in the description.

### Cited Findings
- [C] YouTube normalizes to about -14 LUFS integrated. It turns loud audio down but does not reliably raise quiet audio. — [Production Advice](https://productionadvice.co.uk/how-loud/), [meterplugs (2019; older)](https://www.meterplugs.com/blog/2019/09/18/youtube-changes-loudness-reference-to-14-lufs.html)
- [C] TikTok has no published target; sources claim about -14 internally, adaptive (xHE-AAC). Other sources say -10 to -12. They conflict. Practical advice is -14 LUFS / -1 dBTP. — [forasoft LUFS targets 2026](https://www.forasoft.com/learn/audio-for-video/articles-audio/lufs-targets-per-platform-2026), [dev.to -14 LUFS](https://dev.to/arthurvalle1_a2586dd2b4bc/mastering-for-reels-tiktok-and-youtube-shorts-the-lufs-14-standard-2ck5), [ffmpeg loudnorm guide](https://dev.to/javidjamae/ffmpeg-loudnorm-filter-ebu-r128-loudness-normalization-guide-15d4)
- [C] Japanese guidance on BGM vs voice:
  - Set BGM to about **-25 dB**, or duck BGM by 30 dB while speaking and return to 15 dB.
  - Voice peaks at -6 to -10 dBFS, with -3 to -6 dB peak headroom.
  - Final adjustment by ear. — [libecity](https://library.libecity.com/articles/01KRSY27DG64WBT2FET4ZDT4S0), [Filmora JP gain](https://filmora.wondershare.jp/basic-concept/what-is-audio-gain.html)
- [A] OpenTracks (formerly DOVA-SYNDROME) license:
  - Renamed on 2026-09-15.
  - Commercial and non-commercial use by individuals or companies is allowed for background use.
  - Credit is "原則不要".
  - Prohibited: political or religious content without composer OK, use as main content (作業用BGM), redistribution or sale, AI training, and **registering tracks or derivative works in Content ID or other fingerprinting**.
  - Composers warrant their tracks are not AI-generated.
  - No track-count application rule appears on the page. — [OpenTracks license](https://opentracks.com/help/articles/license/)
- [A]/[C] YouTube Audio Library: CC-licensed tracks must credit the artist in the description. Standard-license tracks are, per third-party summaries, restricted to YouTube, so a short cross-posted to TikTok should not use them. — [YouTube Help 3376882](https://support.google.com/youtube/answer/3376882), [licenseorg summary](https://licenseorg.com/guide/music-audio/youtube-audio-library)
- [A] TikTok text pacing of 5–10 words/sec is an indirect cap on how fast narrated テロップ can go. — [TikTok Ads Help](https://ads.tiktok.com/resources/help/article/creative-best-practices?lang=en)

### Inferences
- [D] Speech speed:
  - VOICEVOX default ずんだもん runs at about 6–7 mora/s. Shorts creators commonly use **speedScale 1.1–1.3**. This is unsourced common practice; test it.
  - Captions displayed as full sentences will exceed Netflix's 4 characters/s. That is acceptable because the audio carries the content, but keep each テロップ on screen at least about 1.0–1.5 s.
- [D] Mixing chain in code:
  - Normalize each TTS clip to about -16 LUFS.
  - Place BGM at about -36 to -40 LUFS short-term (about 20–24 dB under the voice) with sidechain ducking of 6–10 dB.
  - Use SFX (ding for correct, buzzer for wrong, whoosh for transitions, pop for option reveal) at about -20 to -24 LUFS momentary.
  - Final pass with ffmpeg: `loudnorm=I=-14:TP=-1:LRA=11`.
- [D] Pick BGM that is instrumental, 100–130 BPM and without vocals, so it doesn't mask Japanese speech.

### Gaps
- No official TikTok loudness spec. No research-grade source on optimal TTS speed for Japanese shorts.
- The YouTube Audio Library license page itself was not fetched. The third-party claim that it is YouTube-only is [C].
- Whether OpenTracks keeps DOVA's old rule requiring an application for 21 or more tracks in one work was not confirmed. The page fetched showed no such rule.

## Q6. Cover/first-frame design for Shorts

### Takeaway
As of 2026:
- On mobile, creators can still pick **any frame** in the YouTube app.
- On desktop, they choose from **3 suggested frames**.
- **YouTube Partner Program creators can now upload custom Shorts thumbnails**, rolling out gradually. Google's blog post is dated 2026-07-24.
- The help center lists Shorts thumbnail specs: **9:16, 2160x3840 recommended, minimum height 640px, 50 MB on desktop**.
- Still, many feed surfaces autoplay, so the **first frame should double as the cover**.

### Cited Findings
- [A] YouTube Official Blog: "YouTube Partner Program creators can start uploading custom thumbnails for Shorts", with more creators to follow gradually. Creators can "choose from three suggested thumbnail frames for Shorts on desktop" and "still pick any frame from the video through the YouTube app on mobile". The fetched date was July 24, 2026. — [blog.youtube: Making thumbnails easier](https://blog.youtube/news-and-events/making-thumbnails-easier-on-youtube/)
- [A] YouTube Help: upload custom Shorts thumbnails via Studio, Content, Shorts, Thumbnail, Upload file. The recommended resolution is "2160 x 3840 for Shorts", minimum height 640px, 9:16 aspect, 50 MB limit on desktop. — [YouTube Help 72431](https://support.google.com/youtube/answer/72431?hl=en)
- [C] Earlier guidance and some third-party pages say Shorts thumbnails are frame-select only, on mobile only. This is **outdated**: it predates the 2025–2026 changes. — [vidIQ Shorts thumbnails](https://vidiq.com/blog/post/youtube-shorts-custom-thumbnails/), [socialmediatoday (iOS frame select; older)](https://www.socialmediatoday.com/news/youtube-will-now-enable-creators-on-ios-to-select-a-thumbnail-for-their-sho/645265)

### Inferences
- [D] Design frame 0 as a cover:
  - Big question テロップ of 100–130px, ≤12 characters per line, at y about 300–900.
  - Both characters visible with a strong expression.
  - High-contrast background.
  - No fade-in from black. The hook must be readable at frame 0, which also satisfies TikTok's "key message in the first seconds".
- [D] Also export a 2160x3840 still of that frame for custom upload where the channel is eligible (YPP).
- [D] TikTok covers are chosen in-app (frame or cover text). Keep the cover's key text away from the edges, because grid views crop to about 3:4.

### Gaps
- The TikTok cover and grid crop ratio was not verified from an official source.
- No data on whether custom Shorts thumbnails change feed CTR, since the Shorts feed autoplays. They mainly affect search, channel and related surfaces.
