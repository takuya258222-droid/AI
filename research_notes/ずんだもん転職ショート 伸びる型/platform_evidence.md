# Platform-level performance drivers: YouTube Shorts & TikTok (2025–2026 evidence)

Evidence-strength labels used throughout:
- **[OFFICIAL]** = YouTube Help / blog.youtube / TikTok newsroom / TikTok for Business, read directly or quoted in reliable press
- **[OFFICIAL-2nd]** = official statement reported via press, not read on the primary page this session
- **[STUDY n=…]** = third-party dataset with a stated sample size
- **[PRACTITIONER]** = creator/vendor/blog claim, no disclosed dataset
- **[OLD]** = dated before 2025
- **[UNVERIFIED-KNOWLEDGE]** = from researcher's prior knowledge, not re-fetched this session. Verify before relying on it.

Research run 2026-12-01; 17 tool calls in total.

---

## Q1. How YouTube describes Shorts recommendation and metrics (視聴を継続, APV, engaged views, March 2025 view change, freshness)

### Takeaway
YouTube's official line is that the Shorts feed is personalized, ranks largely on whether viewers choose to watch rather than skip, and "may tune up on the recency of content." Since 2025-03-31 a public "view" counts every start or replay, and the older "engaged views" metric is still what drives YPP eligibility and revenue. YouTube publishes **no official benchmark** for "viewed vs swiped away" (視聴を継続 vs スワイプ). The numbers that circulate are creator-reported and should be treated as channel-relative.

### Cited Findings
- **[OFFICIAL]** Studio metric "Viewed vs. swiped away" = "the percentage of times viewers viewed your Shorts versus swiped away." It appears in Analytics → Content → Shorts. — [YouTube Help: Understand your content performance](https://support.google.com/youtube/answer/12220281)
- **[OFFICIAL]** "How YouTube recommendations work" says the Shorts Feed is personalized "to reflect what we think you want to see next." Listed inputs include subscriptions, likes, dislikes, "Not interested" and "Don't recommend channel." — [YouTube Help 16089387](https://support.google.com/youtube/answer/16089387?hl=en)
- **[OFFICIAL]** "Good to know about recommendations" makes these points:
  - The Shorts feed "may tune up on the recency of content," which makes it good for discovering new creators.
  - Interest carries across formats: "A viewer that often engages with your long-form videos might see your Shorts recommended."
  - Trying Shorts, VODs or livestreams "will not inherently confuse the algorithm."
  - There is no optimal video length in general.
  - The page says nothing about posting frequency or upload time.
  — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en) (Japanese version: [hl=ja](https://support.google.com/youtube/answer/16559651?hl=ja))
- **[OFFICIAL-2nd]** YouTube: a Short's performance "is dictated by whether or not people are choosing to watch and not skip a video in the Shorts feed." — [Search Engine Journal](https://www.searchenginejournal.com/youtube-shorts-algorithm/543939/)
- **[OFFICIAL-2nd, OLD 2023]** Todd Sherman, then Shorts product lead, on Creator Insider:
  - Shorts is a lean-back feed where viewers flip through "hundreds of videos versus maybe 10 or 20" in long-form, so the feed prioritizes diversity.
  - A Short is tested on a small audience, and reach widens or narrows with their response.
  — [TechCrunch 2023-08-25](https://techcrunch.com/2023/08/25/youtube-demystifies-the-shorts-algorithm-views-and-answers-other-creator-questions/); [Yahoo](https://sports.yahoo.com/youtube-demystifies-shorts-algorithm-views-161321949.html)
- **[OFFICIAL-2nd]** May 2025: YouTube stated that Shorts and long-form use separate recommendation systems. — referenced in [vidIQ 2026 Shorts algorithm guide](https://vidiq.com/blog/post/youtube-shorts-algorithm/) (secondary)
- **[OFFICIAL-2nd] March 31, 2025 view-count change**
  - What changed:
    - Shorts views now count every time a Short starts or replays, with no minimum watch time.
    - The old metric was renamed **"engaged views"** and is visible in Analytics Advanced Mode.
  - YPP impact:
    - YPP eligibility and revenue share are unaffected because both stay based on engaged views.
    - Compare against pre-3/31 content using engaged views.
  — [TechCrunch 2025-03-26](https://techcrunch.com/2025/03/26/youtube-is-changing-how-youtube-shorts-views-are-counted); [Tubefilter](https://www.tubefilter.com/2025/03/26/youtube-shorts-views-counting-stats/); [Search Engine Journal](https://www.searchenginejournal.com/youtube-changes-shorts-view-counts-no-change-to-monetization/543005/)
  - Practical consequence: the public view count is inflated by loops and replays. Engaged views and viewed-vs-swiped are the more meaningful KPIs.
- **[PRACTITIONER / analyst, UNCONFIRMED] Freshness shift (Sept 2025)**
  - Retention strategist Mario Joos posted a thread on 2025-11-30 covering 7 unnamed large Shorts channels (100M–1B monthly views).
  - His charts show that Shorts older than about **28–30 days** got "far fewer impressions" starting mid-September 2025.
  - No percentages were given. Joos calls it "a working theory and not a confirmed fact," and some creators reported no drop.
  - YouTube has **not** confirmed any change.
  — [Search Engine Journal 2025-12-05](https://www.searchenginejournal.com/youtube-shorts-algorithm-may-now-favor-fresh-over-evergreen/562661/); [Tubefilter 2025-12-05](https://www.tubefilter.com/2025/12/05/youtube-shorts-algorithm-change-new-uploads/amp/)
  - This is consistent with the official "may tune up on the recency" wording above.
- **Benchmarks for 視聴を継続 (viewed rate)**
  - **[PRACTITIONER]** YouTube publishes no official benchmarks for viewed vs swiped away, retention, or any other Shorts metric. — [1of10 2026](https://1of10.com/blog/youtube-shorts-analytics/)
  - **[PRACTITIONER]** One creator table rates a viewed rate of 70–79% as "middling" and ≥80% as "strong," with no dataset disclosed. — summarized via [contentstudio](https://contentstudio.io/blog/youtube-shorts-analytics-guide) / [fluxnote](https://fluxnote.io/guides/good-audience-retention-youtube-shorts) (low reliability)
  - **[PRACTITIONER]** Counter-example: a real channel's 90-day ratio was **26.6% viewed vs 73.4% swiped**. Advice is to benchmark against your own channel. — [Social Media Examiner](https://www.socialmediaexaminer.com/how-to-analyze-your-youtube-shorts/)
  - **[PRACTITIONER]** "≥70%" figures that circulate usually refer to **average percentage viewed (APV)**, not the viewed rate. — [1of10](https://1of10.com/blog/youtube-shorts-analytics/); [bytecap](https://www.bytecap.io/research/youtube-shorts-retention-benchmarks)
  - **[STUDY, OLD]** The only dataset found is from April 2023: 5,400 Shorts across 33 channels. It is old and small. — cited by [Shortimize](https://www.shortimize.com/blog/how-to-analyze-youtube-shorts-performance)
  - **[STUDY, paywalled]** eMarketer has a chart of "YouTube Shorts average percentage viewed (APV) worldwide by select industry, Q2 2025 vs Q2 2026." The values could not be read. — [eMarketer chart 372495](https://www.emarketer.com/chart/c/372495/youtube-shorts-average-percentage-viewed-apv-worldwide-by-select-industry-q2-2025-vs-q2-2026-372495)

### Inferences
- The officially confirmed KPI hierarchy for a Shorts series is:
  1. Viewed vs swiped (the decision made in the first second or so)
  2. APV / retention curve
  3. Engaged views
  4. Likes, subscriptions and negative feedback ("Not interested")
- Public view counts after 2025-03 are not comparable with older numbers.
- Given the recency tuning (official) and the 28–30 day decay claim (unconfirmed), a steady stream of fresh uploads probably matters more than evergreen back-catalog for Shorts.

### Gaps
- No official numeric benchmark for 視聴を継続 or APV exists. No large 2025–2026 public dataset on viewed rate was found.
- I couldn't access the eMarketer APV values.
- I found no official YouTube statement on posting frequency or time-of-day for Shorts.

---

## Q2. Length, hooks, loops, captions/text, sound, posting frequency/time, comments/shares

### Takeaway
The official guidance is thin:
- TikTok says strong signals include finishing a longer video, and its ads guidance says to land the proposition in the first 3 seconds.
- YouTube says only that the feed depends on viewers choosing not to skip.

On length, large third-party TikTok datasets agree that **longer videos (60s–3min) get more views/reach, while ~15–30s videos get the highest engagement rate**. Hook-timing numbers such as "1.5 seconds" and "71% decide in 3s" are practitioner or survey claims. I found no rigorous 2025–2026 studies isolating captions, loops or sounds.

### Cited Findings
- **Length: YouTube.**
  - **[UNVERIFIED-KNOWLEDGE]** Since 2024-10-15, Shorts can be up to 3 minutes long for square or vertical uploads. — [blog.youtube Shorts 3-min announcement (Oct 2024)](https://blog.youtube/news-and-events/new-youtube-shorts-features-october-2024/) (URL not re-verified)
  - **[OFFICIAL]** "No optimal length" in general. — [YouTube Help 16559651](https://support.google.com/youtube/answer/16559651?hl=en)
- **Length: TikTok, Buffer [STUDY n≈1.1M TikToks, published 2025-03-17].** Methodology is not described, and the metrics are median reach and median watch time.

  | Length | Median reach | Median watch time |
  |---|---|---|
  | 5–10s | 194 | 3.1s |
  | 30–60s | 302 | 6.9s |
  | 60s–10min | 432.5 | 11.3s |

  - Over-60s videos had +70.3% reach vs 10–30s and +95.7% vs 5–10s.
  - Share of posts by length: 10–30s was 33.7% and 5–10s was 22.2%.
  — [Buffer](https://buffer.com/resources/longer-tiktoks-get-more-views-data/)
- **Length: TikTok, Socialinsider [STUDY n=8,000,795 organic brand TikToks, Jan–Jun 2026; follower cutoffs inconsistently stated].**

  | Length | Avg engagement rate | Median views |
  |---|---|---|
  | 0–15s | 5.90% | 1,274 |
  | 15–30s | **6.00%** (highest) | 1,000 |
  | 30–60s | 4.20% | 2,200 |
  | 60–90s | 4.80% | 7,200 |
  | 90–120s | 5.15% | 9,620 |
  | 120–180s | 5.50% | **11,136** (highest) |
  | >180s | 5.90% | 10,150 |

  - Engagement rate = (likes + comments + shares) / views.
  - The page has no data on hooks, captions or faces.
  — [Socialinsider](https://www.socialinsider.io/blog/how-long-are-tiktok-videos/)
  - Conflict: Socialinsider's 2025 video-statistics roundup says 2-minute TikToks have the best engagement *and* views. — [Socialinsider 2025](https://www.socialinsider.io/blog/social-media-video-trends/)
- **[STUDY n=32,000]** Fanpage Karma found that 30–90s TikToks get roughly 2× the interaction rate of very short or very long ones (date not confirmed). — [Fanpage Karma](https://www.fanpagekarma.com/insights/optimal-tiktok-video-length/)
- **[UNVERIFIED-KNOWLEDGE]** TikTok's Creator Rewards Program pays only for videos longer than 1 minute. This is a structural incentive toward longer content. — [TikTok Creator Rewards](https://www.tiktok.com/creator-academy) (not re-verified)
- **Hooks**
  - **[OFFICIAL, ads context]** TikTok Academy episode: "the hook, the first 1–3 seconds that make or break your TikTok ad." — [TikTok Academy](https://www.tiktokacademy.com/sl/1951c44e)
  - **[OFFICIAL-2nd]** TikTok for Business: "Introduce your content proposition in the first 3 seconds for better recall and awareness." — quoted by [Teleprompter.com](https://teleprompter.com/blog/tiktok-3-second-rule)
  - **[PRACTITIONER/survey]** "71% of TikTok users decide whether to keep watching within the first three seconds." — [Influencer Marketing Hub](https://influencermarketinghub.com/viral-tiktok-hooks-examples/)
  - **[PRACTITIONER]** The algorithm decides at about 1.5 seconds. This vendor claim is unverified. — [Opus](https://www.opus.pro/blog/tiktok-hook-formulas)
- **Completion and loops**
  - **[OFFICIAL, OLD 2020]** TikTok: strong signals such as "finishing a longer video" outweigh weak ones. — [TikTok Newsroom 2020-06-18](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
  - On YouTube, replays now add to the public view count (see Q1) but not necessarily to engaged views.
  - I found no 2025–2026 study that isolates loop or rewatch effects.
- **Captions, on-screen text and sound**
  - **[OFFICIAL, OLD 2020]** TikTok uses "video information" such as captions, sounds and hashtags to understand content. — [TikTok Newsroom](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
  - I found no 2025–2026 large-sample study quantifying the uplift from captions or trending sounds.
- **Posting time**
  - **[STUDY n=7.1M posts, 2026]** Buffer's best single slot on TikTok is Sunday 9 a.m. local time. — [Buffer](https://buffer.com/resources/best-time-to-post-on-tiktok)
  - **[STUDY]** Sprout Social 2026 recommends Tuesday–Thursday, 2–6 p.m. — via search summary of [Buffer/Sprout comparison](https://buffer.com/library/best-time-to-post-social-media/)
  - Studies disagree, so treat posting time as a weak lever.
- **Comments and shares**
  - **[OFFICIAL]** TikTok lists likes, shares, comments and follows as interaction signals. — [TikTok Newsroom](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
  - **[OFFICIAL]** YouTube lists likes, dislikes, "Not interested" and subscriptions. — [YouTube Help 16089387](https://support.google.com/youtube/answer/16089387?hl=en)
  - Neither platform publishes weights.

### Inferences
- On both platforms the first decision is "watch or swipe." Putting the core proposition and the visual payoff in the first 1–3 seconds is the one hook rule with quasi-official backing.
- For a talking-character series:
  - Around 20–40s is likely to maximize the viewed rate and completion.
  - 60s or longer is worth testing on TikTok for reach and Creator Rewards eligibility.
  - Track the viewed rate and APV per length bucket on your own channel rather than copying averages.

### Gaps
- I found no 2025–2026 large-n studies on:
  - captions or on-screen text
  - loops
  - faces vs faceless or AI-voice content
  - trending sounds, specifically for Shorts
- Hootsuite and Dash Hudson TikTok studies were not retrieved in this session.

---

## Q3. TikTok official guidance on the For You feed

### Takeaway
TikTok's canonical explanation (2020, still referenced) ranks content on user interactions, video information and device settings. Follower count and past hits are explicitly **not** direct factors.

### Cited Findings
- **[OFFICIAL, OLD 2020-06-18]** TikTok Newsroom explains the For You feed:
  - Factors:
    - user interactions (likes, shares, follows, comments, content created)
    - video information (captions, sounds, hashtags)
    - device and account settings (language, country, device type)
  - Weighting:
    - Strong signals (e.g., finishing a longer video) outweigh weak ones (e.g., shared country).
    - Device and account settings are lower-weighted.
  - Not used: follower count and previous high-performing videos are not "direct factors."
  — [TikTok Newsroom](https://newsroom.tiktok.com/en-us/how-tiktok-recommends-videos-for-you)
- **[OFFICIAL, ads]** Put the hook in the first 1–3 seconds and the proposition within 3 seconds. — see Q2.
- **[UNVERIFIED-KNOWLEDGE]** TikTok's Community Guidelines include "For You feed eligibility standards." Unoriginal or low-quality reposted content, and content made only to game the feed, may be ineligible for the For You feed. — [TikTok Community Guidelines](https://www.tiktok.com/community-guidelines/en/fyf-standards) (not re-fetched; the support FAQ redirect returned an empty page)

### Inferences
- Because follower count is not a direct factor, a new account can break out on single videos. This favors a high-volume test-and-learn approach, as long as each video is distinct.

### Gaps
- I could not retrieve the current TikTok Support or Creator Academy pages this session (redirect gave empty content). I found no newer official TikTok statement (2025–2026) on ranking factors.

---

## Q4. YPP "inauthentic content" policy (July 15, 2025) and templated AI-voice Shorts

### Takeaway
On 2025-07-15 YouTube renamed "repetitious content" to **"inauthentic content"** and clarified that it covers mass-produced or repetitive content, explicitly including templated and AI-generated material. YouTube framed this as a clarification, not a new policy. It applies to the **whole channel**. A templated AI-voice series is compliant only if each video carries substantively different narrative, commentary or educational value.

### Cited Findings
- **[OFFICIAL]** YouTube channel monetization policies:
  - **Not allowed:**
    - "Image slideshows, templated storylines, or scrolling text with minimal or no narrative, commentary, or educational value"
    - "AI-generated content made with generic or unoriginal templates giving the impression of mass production"
    - "Content that exclusively features readings of other materials you did not originally create"
  - **Allowed:**
    - "Same intro and outro for your videos, but the bulk of your content is different"
    - AI used with creative vision, e.g., "using AI to edit your video scripts or generate a unique background visual"
  - Channels that "heavily rely on generic templates" are flagged.
  - The policy is evaluated at the channel level and is separate from copyright.
  - The page's latest dated change is July 15, 2025.
  — [YouTube Help 1311392](https://support.google.com/youtube/answer/1311392?hl=en)
- **[OFFICIAL-2nd]** YouTube's examples include channels uploading narrated stories with only superficial differences, and slideshows with the same narration. Penalty: suspension or removal from YPP. YouTube said reaction/commentary channels are not the target. — [TechCrunch 2025-07-09](https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows); [SEJ clarification](https://www.searchenginejournal.com/youtube-monetization-update-spam-not-reaction-channels/550755/); [Social Media Today](https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/)

### Inferences (compliance checklist for templated ずんだもん-style shorts)
- A fixed character, voice, intro/outro and layout are fine, since the official policy allows the same intro/outro.
- Risk comes from scripts that differ only superficially, such as swapping a job title in the same story arc.
- Each episode should therefore carry a distinct, substantive point, for example concrete career advice, data or a scenario with commentary.
- Vary the structure and visuals across episodes.
- Avoid pure reading of third-party text, such as job postings or articles read verbatim.
- Add original commentary or analysis.
- Watch the channel as a whole, since enforcement is channel-level.
- Consider disclosing synthetic or altered content where required by YouTube's AI-disclosure rules. That requirement was not researched in this session.

### Gaps
- I found no post-July-2025 enforcement data, such as how many channels were demonetized or what the thresholds are.
- How the policy treats VOICEVOX-type character voices specifically has not been addressed officially.

---

## Q5. Japan-specific data

### Takeaway
Japan is a large short-video market: TikTok reports over 42M MAU and YouTube over 80M monthly users. Shorts use among Gen Z is very high, but the "77% daily" claim may be a misreading of a monthly figure. I found no public 2025–2026 hour-of-day data specific to Shorts or TikTok in Japan.

### Cited Findings
- **[OFFICIAL]** TikTok Japan: monthly users passed **42 million** (TikTok + TikTok Lite), announced 2025-11-27. — [TikTok Newsroom JP](https://newsroom.tiktok.com/tiktok-mau-4200?lang=ja-JP); [TikTok for Business JP Year End Summit 2025](https://ads.tiktok.com/business/ja/blog/year-end-summit-2025)
- **[STUDY, Hakuhodo 2025]** About 1 in 3 Japanese use TikTok. Users' average age rose to **39.2**, and weekly users are about 10× the 2019 level. — [livedoor/Hakuhodo](https://news.livedoor.com/article/detail/29678484/)
- **[OFFICIAL-2nd] YouTube Brandcast Japan 2026 (Oct 29)**
  - YouTube has over 80M monthly users in Japan.
  - Among 18–29s, YouTube viewing time exceeds all terrestrial TV channels combined.
  - "77%+ of Gen Z use Shorts" — [Advertimes](https://www.advertimes.com/?p=563063)
  - Conflict: the Google Brandcast deck appears to label the 77% figure as "at least once a month" among Gen Z aged 18–28, based on a Google/Kantar survey of n=315 in April 2025. Advertimes says "daily." — [Brandcast JP 2026 deck](https://services.google.com/fh/files/events/brandcastjp2026.pdf)
- **[OFFICIAL-2nd, OLD 2024]** Google: YouTube Shorts users in Japan grew about 20% YoY. — [Web担当者Forum 2024-10-30](https://webtan.impress.co.jp/n/2024/10/30/48021)
- **[STUDY n=531, Jan 2026, YouTube overall, not Shorts]**
  - 65% of respondents use YouTube almost daily.
  - Teens most often watch "before bed" (70.91%), while users in their 40s skew to daytime.
  — [GameBusiness.jp 2026-03-04](https://www.gamebusiness.jp/article/2026/03/04/26325.html)
- **[OFFICIAL]** The YouTube Impact Report Japan 2025 exists, but I didn't extract its numbers. — [blog.youtube JP](https://blog.youtube/intl/ja-jp/news-and-events/2025-jp-youtube-impact-report/)

### Inferences
- A career-change (転職) audience is mostly working-age adults aged 25–39. TikTok Japan's aging user base (average 39.2) is favorable for this topic.
- Evening and before-bed slots are plausible for Japanese viewers, but this rests on general YouTube survey data. Platform hour-of-day studies are US-centric and inconsistent, so test this rather than assume it.

### Gaps
- I found no Japan-specific hour-of-day data for Shorts or TikTok, and no Japan benchmarks for viewed rate or APV.
- I didn't consult the Think with Google Japan Shorts behavior study or the TikTok for Business JP creative best-practice pages this session.
