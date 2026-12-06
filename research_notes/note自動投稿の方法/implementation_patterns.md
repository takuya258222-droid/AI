# note.com Automated Posting: Implementation Patterns and Authentication

## How does note.com's login flow work technically?

### Takeaway
note.com uses a standard session-cookie login via `POST /api/v1/sessions/sign_in` with email, password, and a reCAPTCHA token. The reCAPTCHA requirement effectively blocks fully automated login, so practitioners extract cookies from an already-authenticated browser session instead.

### Cited Findings
- The login endpoint is `POST /api/v1/sessions/sign_in`, accepting JSON fields `login` (email), `password`, and `g_recaptcha_response`. A 2xx response can come back without a session cookie when the reCAPTCHA token is missing or invalid. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- The login request uses `Content-Type: application/json`. Status codes alone cannot confirm login success; the session cookie must also be present. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- Automated Selenium login is unreliable due to page structure changes. One developer switched to manually extracting cookies with a ~30-day validity. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- Playwright with `headless=False` can sometimes pass reCAPTCHA for login, but manual intervention may be needed if a challenge appears. Two-factor authentication cannot be fully automated. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)

### Inferences
- The reCAPTCHA on login is the primary barrier to full automation. All successful automation projects bypass it by reusing manually-obtained cookies rather than programmatically solving the CAPTCHA.
- note.com likely uses Google reCAPTCHA v2 or v3, given the `g_recaptcha_response` parameter name.

### Gaps
- The exact reCAPTCHA version (v2 checkbox vs v3 invisible) is not confirmed by any source.
- Whether note.com supports OAuth login (Google, Twitter/X, Apple) for the API login flow is not documented. OAuth login buttons exist on the UI, but no source describes using OAuth tokens for API authentication.


## What authentication tokens or cookies are needed to maintain a session?

### Takeaway
Two cookies are central: `_note_session_v5` (the session identifier) and `XSRF-TOKEN` (the CSRF protection token). Some sources also reference `note_gql_auth_token`. The XSRF-TOKEN value is URL-encoded in the cookie and must be URL-decoded before being sent as the `X-XSRF-TOKEN` request header.

### Cited Findings
- The primary session cookie is `_note_session_v5`, set on domain `note.com`. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html); [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- Authentication also uses `note_gql_auth_token` alongside `_note_session_v5`. Both are obtained from browser DevTools. -- [API認証をCookie方式に刷新 (zenn.dev)](https://zenn.dev/centervil/articles/2025-04-22_053_dev-diary)
- Environment variable names used in automation projects: `NOTE_AUTH_TOKEN` (for `note_gql_auth_token`) and `NOTE_SESSION_V5` (for `_note_session_v5`). -- [API経由記事投稿機能の動作確認 (zenn.dev)](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)
- The `XSRF-TOKEN` cookie value is URL-encoded. It must be URL-decoded before being placed in the `X-XSRF-TOKEN` request header, or authentication fails. -- [Multiple sources in search results about cookie automation]
- A note-com-mcp session-capture script reads the `XSRF-TOKEN` cookie from the browser session after login and stores it alongside other cookies for later API calls. -- [capture-session-playwright.js (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/blob/350658dd549e0e32c18e5bb4e844663df7e499f3/scripts/capture-session-playwright.js)
- Cookies appear to last approximately 30 days before expiring. One author recommends a 14-day staleness warning for saved cookies. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b); [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- `GET /api/v2/current_user` returns user data (`id`, `urlname`, `nickname`) and can be used to verify session validity. HTTP 401 indicates session expiry. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)

### Inferences
- note.com follows a Laravel/Rails-style CSRF pattern: a cookie named `XSRF-TOKEN` whose value should be echoed in the `X-XSRF-TOKEN` header on state-changing requests (POST, PUT, DELETE).
- The `note_gql_auth_token` cookie name suggests note.com has a GraphQL layer, though no source confirms a public GraphQL endpoint.
- Practical session lifetime is about 30 days, requiring periodic manual cookie renewal for long-running automation.

### Gaps
- The exact relationship between `_note_session_v5` and `note_gql_auth_token` is unclear -- whether both are always required, or only one suffices for REST API calls vs GraphQL.
- Whether the XSRF token is strictly required for all write operations or only some is not definitively confirmed.


## How do OAuth providers (Google, Twitter/X) affect automation?

### Takeaway
No source documents using OAuth provider tokens for API-level automation. OAuth login exists on the note.com UI but appears to result in the same session cookies, so it does not provide an alternative programmatic authentication path.

### Cited Findings
- No search results describe using Google or Twitter/X OAuth tokens to authenticate against note.com's internal APIs. All automation approaches use the session cookies that result from any login method.

### Inferences
- OAuth login (Google, Twitter/X, Apple) on note.com is a UI convenience that produces the same `_note_session_v5` cookie. It does not expose an OAuth bearer token that could be used for API calls.
- For automation, the login method is irrelevant; what matters is capturing the resulting cookies.

### Gaps
- Whether note.com ever issues OAuth-compatible tokens for third-party use is unknown.
- The full list of supported OAuth providers on note.com's current login page was not confirmed in search results.


## What is the workflow for programmatically creating an article?

### Takeaway
The typical flow is: (1) create an article entry via `POST /api/v1/text_notes`, (2) save as draft via `POST /api/v1/text_notes/draft_save`, and optionally (3) publish. The exact publish endpoint is less well-documented but appears to involve `PUT /v1/text_notes/{id}` or similar.

### Cited Findings
- **Step 1 -- Create article entry:**
  ```
  POST https://note.com/api/v1/text_notes
  Body: {"name": "Article Title", "body": "Article body text"}
  Response: JSON with data.id containing the new article's numeric ID
  ```
  Sending `status: 'draft'` in this request returned 422 Unprocessable Entity. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

- **Step 2 -- Save draft:**
  ```
  POST https://note.com/api/v1/text_notes/draft_save?id={note_id}&is_temp_saved=true
  Body: {
    "body": "Article body",
    "body_length": 4,
    "name": "Article Title",
    "index": false,
    "is_lead_form": false
  }
  Response: 201 Created
  ```
  -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

- **Step 3 -- Publish:** One source references `/api/v2/notes/{key}/publish` as the publish endpoint. An MCP server project uses `PUT /v1/text_notes/{id}` to publish, resolving the numeric ID from draft detail first. -- [Search results summary]; [note-com-mcp (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree/350658dd549e0e32c18e5bb4e844663df7e499f3)

- Required request headers include `Origin` and `Referer` to mimic browser behavior. Without these, requests may be rejected. -- [API経由記事投稿機能の動作確認 (zenn.dev)](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)

- A developer trying `POST /api/v1/notes` received a 404, suggesting endpoint paths have changed over time. The correct path as of mid-2025 appears to be `/api/v1/text_notes`. -- [API経由記事投稿機能の動作確認 (zenn.dev)](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)

- The note.com MCP server indicates there is no API-level update or delete for published notes. -- [note-com-mcp (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree/350658dd549e0e32c18e5bb4e844663df7e499f3)

### Inferences
- The API distinguishes between creating an article record and saving its content as a draft -- these are separate calls.
- Endpoint paths are versioned inconsistently (v1, v2, v3 mixed), and have changed over time, making reverse-engineered implementations fragile.
- The `text_notes` path suggests separate endpoints likely exist for other content types (e.g., `image_notes`, `sound_notes`, `movie_notes`).

### Gaps
- The exact publish endpoint and its required parameters are not confirmed by a single authoritative source.
- Whether publishing requires additional fields (hashtags, pricing, preview settings) in the same call or separate calls is undocumented.
- The complete list of fields accepted by the create and draft-save endpoints is unknown.


## How does note.com handle image uploads?

### Takeaway
Image upload uses a presigned S3 URL flow: first obtain a signed upload URL from note.com's API, then upload the binary directly to S3, then embed the resulting URL in the article body. Cover images (eyecatch) use a separate endpoint.

### Cited Findings
- Image upload flow: (1) Get a presigned S3 URL from `/api/v3/images/upload`, (2) upload the image binary to S3, (3) embed the resulting S3 URL in the article body. -- [Qiita article on note.com API (qiita.com)](https://qiita.com/lovekapibarasan827/items/ef3f361728356c07f486)
- Cover image (eyecatch/header image) upload uses a separate endpoint: `POST /api/v1/image_upload/note_eyecatch`. -- [Qiita article on note.com API (qiita.com)](https://qiita.com/lovekapibarasan827/items/ef3f361728356c07f486)
- The note-com-mcp server lists `post-draft-note-with-images` as a tool, confirming image handling is part of the posting workflow. -- [note-com-mcp (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree/350658dd549e0e32c18e5bb4e844663df7e499f3)
- note.com's official API (for note pro partners) does not support setting a header image through the official integration. -- [note help center search result summary]

### Inferences
- The presigned URL pattern (common with AWS S3) means note.com offloads image storage to S3. The upload itself goes directly to AWS, not through note.com's servers.
- In-body images and cover images are handled by completely different endpoints and flows.

### Gaps
- The exact request/response format for `/api/v3/images/upload` (what parameters are required, file size limits, accepted formats) is not documented in any source found.
- How uploaded images are referenced in the article body HTML format is not specified.


## Free vs paid article differences in programmatic posting

### Takeaway
No source provides specific API details for setting an article as paid. The official note API (for note pro partners) explicitly does not support paid article configuration, and the unofficial API documentation found does not cover pricing fields.

### Cited Findings
- note's official API integration for partner services does not support paid article settings or header image configuration. -- [note help center search result summary]
- The `is_lead_form` field in the draft save request may relate to lead-generation forms or paywalls, but its exact function is not explained in any source. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

### Inferences
- Paid article configuration likely requires additional API fields (price, free preview length, payment settings) during the publish step, but these are not documented in any community source.
- The absence of paid article support even in the official partner API suggests this is intentionally restricted to the web UI.

### Gaps
- The specific API parameters for setting article price, free preview boundary, and payment method are completely undocumented in available sources.
- Whether the unofficial API supports paid article creation at all is unknown.


## Anti-bot measures (CAPTCHA, rate limiting, fingerprinting)

### Takeaway
note.com uses reCAPTCHA on the login page, and multiple developers report account suspension risks from automated posting. Rate limiting and fingerprinting measures are not explicitly documented but are inferred from community experiences.

### Cited Findings
- reCAPTCHA is present on the login page (`g_recaptcha_response` parameter). It blocks fully automated login attempts. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- GitHub Actions-based automation was blocked by reCAPTCHA when attempting to log in automatically. -- [Zenn developer diary search result]
- One author recommends keeping posting frequency low, inserting sleep times between actions, and adding human-like randomness to reduce account suspension risk. -- [Notes on automated posting (note.com/cyanoteck)](https://note.com/cyanoteck/n/n138393b5c3d0)
- The Playwright automation author suggests saving screenshots and logs on failure, and planning for manual intervention when unexpected popups appear. -- [Notes on automated posting (note.com/cyanoteck)](https://note.com/cyanoteck/n/n138393b5c3d0)
- HTTP 429 (Too Many Requests) responses trigger backoff and retry in one implementation. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- A `User-Agent` string mimicking Chrome 120 on Windows is set in one implementation, suggesting note.com may check User-Agent headers. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)

### Inferences
- note.com actively discourages automation: reCAPTCHA on login, possible rate limiting (429 responses), and account suspensions for automated behavior.
- The recommendation to use realistic User-Agent strings and human-like timing suggests note.com may perform basic fingerprinting or behavioral analysis.
- There is no evidence of advanced fingerprinting (e.g., canvas fingerprinting, WebGL), but the absence of evidence does not confirm absence.

### Gaps
- Specific rate limits (requests per minute/hour) are not documented anywhere.
- Whether note.com uses JavaScript-based bot detection (e.g., Cloudflare, DataDome) beyond reCAPTCHA is unknown.
- The exact conditions that trigger account suspension are not specified.


## Article data model (title, body format, tags, categories)

### Takeaway
Articles use `name` for title and `body` for content. The body format appears to be note.com's own HTML-like format (not standard Markdown). Tags and categories are not documented in the community API sources found.

### Cited Findings
- Title is sent as `name` in the API request. Body is sent as `body`. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- Additional draft metadata fields: `body_length` (integer), `index` (boolean), `is_lead_form` (boolean). -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- One developer converts Markdown to note's HTML format before posting, but the exact HTML structure expected by note.com is not shown. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- Each article has a unique `key` (string identifier) and a numeric `id`. The key appears in URLs like `https://note.com/n/{key}`. -- [Search results summary]
- The article response includes a draft URL in the form `https://note.com/n/xxxxx`. -- [AIエージェントがNote自動投稿を実装するまで (note.com)](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

### Inferences
- note.com's editor likely uses a rich-text JSON or custom HTML format internally (similar to ProseMirror or Slate.js), not raw Markdown. The `body` field likely expects this processed format.
- The `index` field may control whether the article appears in the creator's index/profile page.
- Tags (hashtags) are likely set through a separate field or API call during publishing, but no source confirms this.

### Gaps
- The exact body format (HTML structure, allowed tags, embedded content format) is not documented. This is a critical gap for automation.
- How tags/hashtags are added to an article via the API is completely undocumented in the sources found.
- Category/magazine assignment via API is mentioned in MCP server tools (`add-magazine-note`) but the endpoint details are not available.
- Whether the body supports embedded content (tweets, YouTube, etc.) and how those are formatted is unknown.


## Official note API (note pro)

### Takeaway
note offers an official API exclusively to note pro solution partners. It is not publicly available and has significant limitations compared to what the web UI can do.

### Cited Findings
- The official note API is available only through a business partnership as a "note pro solution partner." Individual users and standard accounts cannot access it. -- [note help center (help-note.com)](https://www.help-note.com/hc/ja/articles/63304278903321)
- The official API does not support paid article settings or header image configuration. -- [note help center search result summary]
- The official API can only integrate with designated partner services. -- [note help center search result summary]

### Inferences
- For individual developers, the only path to automation is through the unofficial (reverse-engineered) API or browser automation.
- The official API's limitations suggest note intentionally restricts programmatic content creation capabilities.

### Gaps
- The full capability list of the official note pro API is not publicly documented.
- Authentication method for the official API (API keys, OAuth, etc.) is unknown.


## Practical cookie extraction methods

### Takeaway
Three main approaches exist for obtaining authentication cookies: manual DevTools extraction, browser_cookie3 library, and Playwright-based session capture. Each has trade-offs between convenience and reliability.

### Cited Findings
- **Manual DevTools:** Open Chrome DevTools > Application > Cookies > `https://note.com`, copy `_note_session_v5` value into `.env` file. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- **browser_cookie3:** Python library that reads cookies directly from Chrome, Edge, or Firefox's cookie store. Can break with browser or OS updates. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html)
- **Playwright session capture:** Log in manually in a Playwright-controlled browser, save state with `storageState` to JSON, reload on subsequent runs. The note-com-mcp project includes a `capture-session-playwright.js` script for this purpose. -- [Notes on automated posting (note.com/cyanoteck)](https://note.com/cyanoteck/n/n138393b5c3d0); [note-com-mcp (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree/350658dd549e0e32c18e5bb4e844663df7e499f3)
- Cookies should be saved with restrictive file permissions (`0o600`). Cookie files and `.env` files should be in `.gitignore`. Session cookies and XSRF tokens must never appear in logs or terminal output. -- [Pythonでnoteにログインする方法 (amepress.client.jp)](https://amepress.client.jp/note-api-login.html); [yuru-sha/note-ops #3 (github.com)](https://github.com/yuru-sha/note-ops/issues/3)

### Inferences
- Playwright session capture is the most robust approach for semi-automated workflows: it handles reCAPTCHA via manual intervention on first run, then reuses cookies automatically.
- A production system should implement cookie expiry monitoring and alert when cookies are approaching the ~30-day limit.

### Gaps
- Whether note.com rotates or invalidates cookies on IP address changes is unknown.
- Whether concurrent use of cookies across multiple IP addresses triggers security measures is unknown.


## Existing open-source implementations

### Takeaway
Several community projects exist for note.com automation, primarily MCP servers and Python scripts. The most active is shimayuz/note-com-mcp. All use cookie-based authentication and reverse-engineered endpoints.

### Cited Findings
- **shimayuz/note-com-mcp:** TypeScript MCP server for note.com. Supports searching, posting drafts (with and without images), commenting, magazine management, and membership features. Uses cookie authentication with Playwright fallback for login. Base URL: `https://note.com/api`. -- [note-com-mcp (glama.ai)](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree/350658dd549e0e32c18e5bb4e844663df7e499f3)
- **yuru-sha/note-ops:** Python-based note.com operations tool with security-hardened credential handling. -- [yuru-sha/note-ops #3 (github.com)](https://github.com/yuru-sha/note-ops/issues/3)
- **note-mcp-community:** Another community MCP server for note.com. -- [note-mcp-community (glama.ai)](https://glama.ai/mcp/servers/new-village/note-mcp-community)
- **centervil's OASIS project:** Python-based automation system documented through a series of Zenn developer diaries. Migrated from email/password auth to cookie auth. -- [Multiple Zenn articles by centervil](https://zenn.dev/centervil/articles/2025-04-22_053_dev-diary)

### Inferences
- The MCP server pattern (shimayuz/note-com-mcp) is the most mature open-source approach and would serve as a good reference implementation.
- All projects face the same fundamental challenges: cookie expiry, endpoint instability, and CSRF token handling.

### Gaps
- None of these projects are officially endorsed by note.com, and using them may violate note.com's terms of service.


## Summary of known API endpoints

### Takeaway
The following is a consolidated list of reverse-engineered endpoints. All are unofficial and subject to change without notice.

### Cited Findings
| Endpoint | Method | Purpose | Source |
|---|---|---|---|
| `/api/v1/sessions/sign_in` | POST | Login (requires reCAPTCHA) | [amepress.client.jp](https://amepress.client.jp/note-api-login.html) |
| `/api/v2/current_user` | GET | Verify session / get user info | [amepress.client.jp](https://amepress.client.jp/note-api-login.html) |
| `/api/v1/text_notes` | POST | Create article entry | [note.com/a_g_e_n_t_b_o_t](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b) |
| `/api/v1/text_notes/draft_save?id={id}&is_temp_saved=true` | POST | Save draft content | [note.com/a_g_e_n_t_b_o_t](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b) |
| `/api/v3/images/upload` | POST | Get presigned S3 URL for image | [qiita.com](https://qiita.com/lovekapibarasan827/items/ef3f361728356c07f486) |
| `/api/v1/image_upload/note_eyecatch` | POST | Upload cover image | [qiita.com](https://qiita.com/lovekapibarasan827/items/ef3f361728356c07f486) |
| `/api/v3/notice_counts` | GET | Get notification counts | [amepress.client.jp](https://amepress.client.jp/note-api-login.html) |
| `/api/v1/my/magazines` | GET | List user's magazines | [amepress.client.jp](https://amepress.client.jp/note-api-login.html) |
| `/api/v1/stats/pv` | GET | Page view statistics | [amepress.client.jp](https://amepress.client.jp/note-api-login.html) |

### Inferences
- API versioning is inconsistent (v1, v2, v3 coexist), suggesting incremental additions over time rather than a planned versioning strategy.
- The endpoint `/api/v1/notes` (without `text_`) returned 404 as of April 2025, confirming that `text_notes` is the correct path for text articles.

### Gaps
- Publish endpoint is uncertain: candidates include `/api/v2/notes/{key}/publish` and `PUT /v1/text_notes/{id}`.
- Tag assignment, category setting, and paid article configuration endpoints are completely unknown.
- Article update and delete endpoints are not documented (the MCP server explicitly states no API-level update or delete exists for published notes).
