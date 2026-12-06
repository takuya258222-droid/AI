# note.com API Investigation for Automated Posting

## Does note.com provide an official public API for posting articles?

### Takeaway
note.com does NOT offer a general-purpose public API. The only official API is restricted to businesses that contract as "solution partners" under note pro, and no public documentation is available for it.

### Cited Findings
- note's help center states that the note API is provided to businesses that sign up as "solution partners" on note pro: "自社のサービスにnote APIを組み込み、noteと連携させたい事業者の方には、note proの「ソリューションパートナー」としてご契約いただいたうえで、note APIを提供しています。" — [note Help Center: note API](https://www.help-note.com/hc/ja/articles/63304278903321)
- note's help page states it has no official public API and that plans for one are undetermined. The only listed options for displaying note content elsewhere are iframe and RSS. — [Zenn: note自動投稿を試みたが、非公式APIを叩く前にやめた話](https://zenn.dev/kiwa_san_san/articles/3ca5cc0996a1b5)
- note.com's `robots.txt` disallows `/api/*` for all crawlers (`User-agent: *`), which signals that the API paths are not intended for public consumption. — [Zenn: note自動投稿を試みたが、非公式APIを叩く前にやめた話](https://zenn.dev/kiwa_san_san/articles/3ca5cc0996a1b5)

### Inferences
- The official API is essentially a B2B product, not a developer platform. Individual creators or hobbyist developers cannot access it.
- note appears to intentionally restrict programmatic access, as evidenced by robots.txt blocking `/api/*` and the lack of any public API documentation.

### Gaps
- The exact capabilities and endpoints of the official note pro solution partner API are unknown, as the documentation is not publicly available.

---

## What internal/unofficial API endpoints exist?

### Takeaway
Community reverse-engineering has identified endpoints under `/api/v1/`, `/api/v2/`, and `/api/v3/` paths, but these are unstable -- several have been reported as returning 404 or 405 errors, suggesting note actively changes or blocks them.

### Cited Findings

**v1 Endpoints (older, partially broken):**
- `POST /api/v1/text_notes` -- Create a new article entry. Returns JSON containing `data.id`. Request body: `{"name": "article title", "body": "article body"}`. — [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- `POST /api/v1/text_notes/draft_save?id={note_id}&is_temp_saved=true` -- Save a draft. Request body: `{"body": "...", "body_length": 4, "name": "title", "index": false, "is_lead_form": false}`. Returns HTTP 201 on success. — [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- `POST /api/v1/upload_image` -- Image upload endpoint (mentioned but no request body details documented). — [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- `POST /api/v1/notes/{numeric_id}/likes` -- Like an article (returned 403; endpoint is incorrect). — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- The v1 `text_notes` endpoint has been reported as returning 405 Not Allowed. — [note.com: 自動投稿非推奨？](https://note.com/akawibaku137/n/nc154955d0220)
- `https://note.com/api/v1/notes` returned 404 Not Found as of April 2025. — [Zenn: API経由記事投稿機能の動作確認と404エラー](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)

**v2 Endpoints:**
- `GET /api/v2/note_list/contents?status=draft` -- List draft articles. — [Glama: note-mcp-community](https://glama.ai/mcp/servers/new-village/note-mcp-community)
- `/api/v2/boards/*/reserved_posts` and `/api/v2/attachments` -- Mentioned in robots.txt as disallowed for specific crawlers. — [Zenn: note自動投稿を試みたが、非公式APIを叩く前にやめた話](https://zenn.dev/kiwa_san_san/articles/3ca5cc0996a1b5)

**v3 Endpoints (newer, partially working):**
- `GET /api/v3/notes?page=1&per=20` -- Fetch new article feed. Returns JSON with `data` array containing articles with `type`, `key`, `name`, `body`, `user` fields. Supports `page` parameter for pagination. — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- `POST /api/v3/notes/{key}/likes` -- Like an article. Uses the alphanumeric `key` (not numeric ID). Returns HTTP 201 on success. — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- `POST /api/v3/notes/{key}/note_comments` -- Post a comment. Requires AST-format JSON body (see below). — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- `POST /api/v3/images/upload/presigned_post` -- Image upload via presigned post. — [WebSearch result summary](https://glama.ai/mcp/servers/new-village/note-mcp-community)

### Inferences
- note.com appears to be migrating from v1 to v3 endpoints, with v1 write endpoints being actively deprecated or blocked.
- The v3 endpoints use alphanumeric `key` identifiers (e.g., `n8699e4e63db3`) rather than numeric IDs for article identification.
- Read-only v3 endpoints appear more stable than write endpoints; article creation/publishing via API remains the most fragile operation.
- A report of "全滅だ。読み取り系のAPIはすべて封鎖された。" (All dead. All read-type APIs have been blocked.) suggests note periodically tightens access even to read endpoints.

### Gaps
- No verified, working endpoint sequence for creating and publishing a new article via v3 was found in any source.
- The exact v3 endpoint for draft creation (if one exists) is not documented in any source found.
- Image upload request body format and required fields for the presigned post endpoint are not documented.

---

## How does authentication work?

### Takeaway
Authentication is cookie-based, using session cookies obtained from browser login. The key cookies are `_note_session_v5` and `NOTE_AUTH_TOKEN`. Cookies expire after roughly 1-4 weeks and must be periodically renewed.

### Cited Findings
- Authentication requires session cookies, primarily `_note_session_v5`. Cookies are valid for approximately 30 days and need periodic manual renewal. — [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)
- One developer used `NOTE_AUTH_TOKEN` and `NOTE_SESSION_V5` cookies stored as environment variables. Cookie authentication worked for read operations but article creation still returned 404. — [Zenn: API経由記事投稿機能の動作確認と404エラー](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)
- Another MCP server notes cookies expire after roughly 1-2 weeks. — [Glama: note-mcp-community](https://glama.ai/mcp/servers/new-village/note-mcp-community)
- Write endpoints may require a CSRF token. One developer received "CSRF token not found" errors during article creation attempts. The token extraction was attempted from HTML pages at `/edit`, `/new`, and `/` via regex. — [Zenn: API経由記事投稿機能の動作確認と404エラー](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)
- One community code sample sets a `Referer` header of `editor.note.com` and an `X-Requested-With` header when creating drafts, suggesting internal endpoints check browser-like headers. — [WebSearch result about note-mcp-community](https://glama.ai/mcp/servers/new-village/note-mcp-community)

### Inferences
- There is no token-based or OAuth authentication; all API access depends on browser session cookies.
- The need for CSRF tokens and browser-like headers (`Referer`, `X-Requested-With`) indicates the API is designed exclusively for the note.com web editor, not for external clients.
- Cookie management is a significant operational burden, requiring periodic manual re-authentication.

### Gaps
- The exact list of required cookies (beyond `_note_session_v5` and `NOTE_AUTH_TOKEN`) is not definitively documented.
- Whether CSRF tokens are required for all write operations or only specific ones is unclear.
- The exact headers required (beyond `Referer` and `X-Requested-With`) are not fully documented.

---

## What are the request formats for creating/updating articles?

### Takeaway
Article content uses an AST (Abstract Syntax Tree) JSON format for rich text, wrapping text in `p` elements inside a `root` node. The exact creation request body for v3 endpoints is not publicly documented.

### Cited Findings

**Comment body format (confirmed working for v3):**
```json
{
  "comment": {
    "type": "root",
    "children": [{
      "type": "element",
      "tag_name": "p",
      "children": [{"type": "text", "value": "Comment text here"}]
    }]
  },
  "acknowledgement": false
}
```
— [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)

**Article creation body (v1, may no longer work):**
```json
{
  "name": "article title",
  "body": "article body text"
}
```
— [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

**Draft save body (v1, may no longer work):**
```json
{
  "body": "article body",
  "body_length": 1234,
  "name": "article title",
  "index": false,
  "is_lead_form": false
}
```
— [note.com: AIエージェントがNote自動投稿を実装するまで](https://note.com/a_g_e_n_t_b_o_t/n/n86da8314430b)

**Feed response format (v3, confirmed working):**
```json
{
  "data": [{
    "type": "TextNote",
    "key": "n8699e4e63db3",
    "name": "Article title",
    "body": "Plain text body...",
    "user": {"urlname": "someuser", "nickname": "Creator name"}
  }],
  "next_page": 2
}
```
— [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)

**Image requirements:**
- Recommended cover image size: 1280x670px. — [Qiita: note API連載 (image normalization)](https://qiita.com/lovekapibarasan827/items/ef3f361728356c07f486)

### Inferences
- The AST format used for comments is likely also used for article bodies in v3, since the note editor uses a rich text editor internally.
- Article creation via API probably requires replicating the exact two-step flow used by the browser editor (create entry, then save draft content).
- A 422 Unprocessable Entity error was reported when mixing up parameters between the create and save steps, indicating the API is strict about request format.

### Gaps
- The exact v3 request body format for article creation/draft is not documented in any source found.
- How the article body should be formatted (plain text, HTML, or AST) for v3 creation is not confirmed.
- The publish step (transitioning from draft to published) has no documented endpoint in any source found.

---

## Are there API rate limits or restrictions?

### Takeaway
Rate limits exist but are not formally documented. Comment posting was throttled after approximately 9 requests, returning HTTP 429. note.com's terms of service prohibit actions that obstruct the service.

### Cited Findings
- Comments return HTTP 429 (`too_many_requests`) after approximately 9 consecutive posts. Recommended workaround: 3-second delay between comments and 5+ minute intervals between batches. — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- No rate limits were observed for "like" operations in testing. — [Qiita: note API連載](https://qiita.com/lovekapibarasan827/items/c8965a563699ea484065)
- note's terms of service include a clause prohibiting actions that obstruct the service. A suspended account will not be notified. — [Zenn: note自動投稿を試みたが、非公式APIを叩く前にやめた話](https://zenn.dev/kiwa_san_san/articles/3ca5cc0996a1b5)
- One user reported losing 6,700 yen from automated posting failures, suggesting economic risk from automation. — [note.com: 自動投稿で6700円を一瞬で溶かした失敗談](https://note.com/sasuu/n/nfcbced53b307)
- A third-party author concluded that note.com "does not recommend" API-based automated posting: "note.comとしてapiによる投稿自体を許可しないという感じの扱い" — [note.com: 自動投稿非推奨？](https://note.com/akawibaku137/n/nc154955d0220)

### Inferences
- Rate limits are likely per-operation and per-session rather than following a formal rate limit scheme.
- note may actively detect and block automated posting patterns, beyond simple rate limiting.
- Account suspension is a real risk for automated API usage, with no prior warning.

### Gaps
- Formal rate limit numbers (requests per minute/hour) for each endpoint type are not documented.
- Whether note actively monitors for or bans automated posting via API (versus simple rate limiting) is not confirmed by an official source.

---

## What alternative approaches exist for automated posting?

### Takeaway
Browser automation (Playwright/Selenium) is the most reliable workaround, though note may not officially sanction it either. Several community MCP servers exist that wrap either API calls or browser automation.

### Cited Findings
- The note-post-mcp project uses Playwright for browser-based login and publishing, saving authentication state to a file. It converts Markdown to note format and publishes via browser automation. — [Glama: note-post-mcp](https://glama.ai/mcp/servers/@Go-555/note-post-mcp/blob/8d19194c4253d92266af88f0ec9ea217bd9f8bed/README.md)
- One developer recommended capturing network requests via Chrome DevTools during manual article creation to identify current working endpoints. — [Zenn: API経由記事投稿機能の動作確認と404エラー](https://zenn.dev/centervil/articles/2025-04-23_054_dev-diary)
- Multiple note.com MCP servers exist: `shimayuz/note-com-mcp` (TypeScript, supports drafts/comments/search), `new-village/note-mcp-community` (community tools), `Go-555/note-post-mcp` (Playwright-based publishing). — [Glama MCP server listings](https://glama.ai/mcp/servers/@shimayuz/note-com-mcp/tree)
- One author built a custom MCP server for note.com that had Claude post to it automatically. — [note.com: noteのカスタムMCPを作ってClaudeから自動投稿させてみた](https://note.com/satokenx/n/n8427a09deec0)

### Inferences
- Browser automation is currently the most practical path to reliable automated posting, since it uses the same flow as a human user.
- The proliferation of MCP servers for note.com suggests significant community interest in automation despite the lack of official support.
- Any automated approach carries risk of breakage due to note.com frontend changes or account action.

### Gaps
- Whether note.com actively detects or penalizes browser automation (Selenium/Playwright) is not confirmed.
- Long-term reliability of any automation approach cannot be assessed given note's pattern of changing endpoints.

---

## Summary of Known Endpoints (as of late 2025)

| Version | Method | Endpoint | Purpose | Status |
|---------|--------|----------|---------|--------|
| v1 | POST | `/api/v1/text_notes` | Create article entry | Reported 404/405 |
| v1 | POST | `/api/v1/text_notes/draft_save?id={id}&is_temp_saved=true` | Save draft | Unknown (last confirmed early 2025) |
| v1 | POST | `/api/v1/upload_image` | Upload image | Unknown |
| v2 | GET | `/api/v2/note_list/contents?status=draft` | List drafts | Reported working (community MCP) |
| v3 | GET | `/api/v3/notes?page=1&per=20` | Fetch article feed | Confirmed working |
| v3 | POST | `/api/v3/notes/{key}/likes` | Like an article | Confirmed working (HTTP 201) |
| v3 | POST | `/api/v3/notes/{key}/note_comments` | Post comment (AST format) | Confirmed working |
| v3 | POST | `/api/v3/images/upload/presigned_post` | Image upload (presigned) | Mentioned, unverified |
| v3 | GET | `/api/v3/notes/{noteId}` | Read article/draft | Mentioned in MCP servers |
