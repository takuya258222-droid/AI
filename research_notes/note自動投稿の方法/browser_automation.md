# Browser Automation Methods for Posting to note.com

## How can Playwright be used to automate posting on note.com?

### Takeaway
Playwright is the most well-documented and practical approach for automating note.com article posting. The typical flow involves reusing a saved browser session (storageState), navigating to the editor URL, filling in the title via a textarea selector, typing into a contenteditable body element, optionally setting tags, and clicking draft-save or publish buttons. No official API exists for individual accounts.

### Cited Findings
- note.com has no public API for individual users. Browser automation with Playwright is the primary method for programmatic posting. The author chose Playwright over the undocumented private API. — [Qiita: noteにPlaywrightで自動投稿](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- The Playwright login flow uses a saved `storageState` JSON file (created via `playwright codegen --save-storage`) rather than automating the login form directly. This avoids CAPTCHA issues at the login screen. — [Qiita: noteにPlaywrightで自動投稿](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- The editor URL is `https://editor.note.com/new` (some sources use `https://note.com/notes/new`). After navigation, the script waits for the title textarea to appear. — [Qiita: noteにPlaywrightで自動投稿](https://qiita.com/akiraak/items/0b7de8642cbf72d81271); [uravation: Claude Codeでnoteの自動投稿](https://uravation.com/media/claude-code-note-auto-post/)
- **Title input**: `page.fill('textarea[placeholder*="タイトル"]', title)` or the selector `[data-placeholder="タイトル"]`. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271); [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- **Body input**: Click `div[contenteditable="true"][role="textbox"]` to focus, then type with `page.keyboard.type()`. An alternative approach uses clipboard paste (pbcopy + Meta+v on macOS) to insert Markdown content. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271); [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- **Thumbnail upload**: Click `button[aria-label="画像を追加"]`, then `button:has-text("画像をアップロード")`, catch the `filechooser` event, and wait for the crop dialog (`div[role="dialog"]`) to settle before clicking save. Fallback: use `input[type="file"]` with `setInputFiles`. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- **Tags**: Fill `input[placeholder*="ハッシュタグ"]` (fallback: `input[role="combobox"]`), then press Enter for each tag. note.com limits tags to 10 per article, 30 characters each (excluding #), and hyphens are not allowed in tags. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271); [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- **Draft save**: Click `button:has-text("下書き保存")` or `[aria-label*="下書き保存"]`, then wait for confirmation text "保存しました". — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- **Publish**: Click `button:has-text("公開に進む")` with `force: true`, wait for the `/publish` URL or the "投稿する" button, then click `button:has-text("投稿する")`. Completion is detected when the URL leaves `/publish` or "投稿しました" text appears. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- The uravation article recommends starting with `headless=False` (visible browser) to visually confirm each step before switching to headless mode. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)

### Inferences
- The storageState approach (saved cookies/localStorage) is preferred over automating the login form because note.com's login page uses reCAPTCHA, which blocks automated login attempts.
- The selectors documented in blog posts are unofficial and subject to breakage when note.com updates its UI. Weekly verification of selector validity is recommended.
- Clipboard-based paste for body content may preserve more formatting than character-by-character typing, but the extent of Markdown-to-rich-text conversion on paste is unconfirmed.

### Gaps
- No source confirmed the exact Markdown-to-rich-text conversion behavior when pasting into note.com's editor. It is unclear which Markdown elements are auto-converted.
- The storageState JSON file's expiration period is not documented. It is unknown how long the saved session remains valid before re-authentication is required.


## What Selenium-based approaches exist for note.com automation?

### Takeaway
Selenium-based approaches for note.com automation exist but are less well-documented than Playwright. The main documented attempt used the `oasis-article` Python library with Selenium/Firefox and failed in CI due to reCAPTCHA blocking. Selenium is primarily documented for scraping note.com content rather than posting.

### Cited Findings
- A developer attempted to use `oasis-article` (a Python library that uses Selenium with Firefox/geckodriver) to automate note.com posting via GitHub Actions. The script failed with `ElementNotInteractableException` on the reCAPTCHA response textarea (`<textarea id="g-recaptcha-response">`), which "could not be scrolled into view." The reCAPTCHA issue was never resolved. — [Zenn: 開発日記 No.111](https://zenn.dev/centervil/articles/2025-06-19_111_dev-diary)
- Workarounds tried for the Selenium/reCAPTCHA issue included: adding `browser-actions/setup-geckodriver@latest`, removing virtual environment steps, installing `oasis-article` dependencies, and creating the Firefox profile directory manually. None bypassed reCAPTCHA. — [Zenn: 開発日記 No.111](https://zenn.dev/centervil/articles/2025-06-19_111_dev-diary)
- The `oasis-article` library is installed via `pip install oasis-article` and stores note.com login credentials in a `.env` file. It can be used with a web UI via `oasis -app`. — [Zenn: 開発日記 No.105](https://zenn.dev/centervil/articles/2025-06-13_105_dev-diary)
- A separate Selenium-based script for scraping note.com (not posting) exists, using Python with requests and BeautifulSoup to extract article text, image counts, hashtags, and like counts. — [note.com article on scraping](https://note.com/karupoimou/n/n4c97d4a2d74f)

### Inferences
- Selenium-based posting to note.com in headless CI environments (like GitHub Actions) is effectively blocked by reCAPTCHA. The reCAPTCHA challenge appears during the login flow when Selenium is detected as a bot.
- For Selenium to work, it likely needs to run with a pre-authenticated session (similar to Playwright's storageState), bypassing the login page entirely. No source documented this approach with Selenium specifically.
- Playwright appears to have an advantage over Selenium for this use case because its storageState feature makes session persistence straightforward.

### Gaps
- No working Selenium code for posting (as opposed to scraping) note.com articles was found. The oasis-article library's internal implementation details were not available.
- It is unknown whether Selenium with a pre-loaded Firefox profile containing valid cookies would bypass the reCAPTCHA issue.


## What are the common challenges (CAPTCHA, dynamic content loading, rich text editor interaction)?

### Takeaway
The three main challenges are: (1) reCAPTCHA on the login page blocks automated login, requiring pre-saved session state; (2) note.com's UI selectors change without notice, breaking automation scripts; and (3) the rich text editor uses contenteditable, requiring careful interaction patterns. Additional concerns include rate limiting and terms-of-service compliance.

### Cited Findings
- reCAPTCHA on note.com's login page is the primary blocker for fully automated flows. A GitHub Actions workflow using Selenium failed entirely due to reCAPTCHA. — [Zenn: 開発日記 No.111](https://zenn.dev/centervil/articles/2025-06-19_111_dev-diary)
- note.com's UI changes can break selectors at any time. The uravation article recommends weekly checks of selector validity. The selectors documented in blog posts are described as unofficial and potentially outdated. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- Login session expiration requires periodic manual re-authentication. When the saved session expires or CAPTCHA appears on login, human intervention is needed. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- note.com's terms of service prohibit spam posting, excessive server load, and mass automated content publication without review. The note pro MCP(beta) also prohibits unreviewed auto-generated mass posting. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- The recommended batch posting guideline from one article is 10-20 articles per session, though this is the author's own estimate, not an official note.com limit. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)

### Inferences
- The storageState/cookie persistence approach is not just a convenience but a necessity: without it, automation is blocked by reCAPTCHA at the login stage.
- Automation scripts should be designed defensively with screenshot capture at each step, explicit waits for elements, and fallback selectors.
- Keeping automation to draft-save (rather than direct publish) is a safer approach that reduces risk of terms-of-service violations and allows human review before publication.

### Gaps
- The exact frequency of note.com UI changes that break selectors is not documented.
- No source described rate limiting behavior (e.g., HTTP 429 responses or temporary account suspension thresholds).


## Are there working code examples or existing tools for note.com browser automation?

### Takeaway
Several tools and code examples exist: a detailed Playwright script on Qiita, the `note-post-mcp` npm package (TypeScript/Playwright), the `oasis-article` Python library (Selenium/Firefox), and the note pro MCP(beta) for enterprise users. The Playwright-based approaches are the most practical for individual accounts.

### Cited Findings
- **Qiita script (Playwright, Node.js)**: A complete script covering thumbnail upload, title/body input, tag setting, draft save, and publish. Uses storageState for auth, configurable via environment variables (`STATE_PATH`, `TITLE`, `BODY`, `THUMB_IMG`, `TAGS`, `NOTE_PUBLIC`, `TIMEOUT_MS`). Screenshots saved at each step. — [Qiita: noteにPlaywrightで自動投稿](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- **note-post-mcp (TypeScript, npm)**: An MCP server package (`@gonuts555/note-post-mcp`) providing `publish_note` and `save_draft` tools. Uses Playwright with Chromium for browser automation. Quality review scored 3.1/5 noting lack of retrieve/update/delete operations. — [MCP Market: Note Post MCP](https://mcpmarket.com/tools/skills/note-com-article-publisher-1); [Glama: note-post-mcp](https://glama.ai/mcp/servers/@Go-555/note-post-mcp/blob/8d19194c4253d92266af88f0ec9ea217bd9f8bed/README.md)
- **note pro MCP(beta)**: An official integration for enterprise note pro users, connecting via `https://note.com/api/mcp` as a custom connector in Claude. Requires note pro subscription and admin setup. Does not support paid article settings. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- **oasis-article (Python, Selenium)**: A pip-installable library (`pip install oasis-article`) that uses Selenium with Firefox for cross-posting to note.com, Zenn, and Qiita. Has a web UI mode (`oasis -app`). Known to fail in headless CI due to reCAPTCHA. — [Zenn: 開発日記 No.105](https://zenn.dev/centervil/articles/2025-06-13_105_dev-diary); [Zenn: 開発日記 No.111](https://zenn.dev/centervil/articles/2025-06-19_111_dev-diary)
- **uravation batch script (Python + Playwright)**: A workflow that reads .md files from a folder, loads title/tags from matching .json files, and posts them in sequence with delays between articles. Includes a separate script using the Claude/Anthropic API to generate articles from topic lists. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)

### Inferences
- For individual (non-enterprise) note.com accounts, Playwright-based automation is the only well-documented working approach.
- The MCP-based tools (note-post-mcp, note pro MCP) represent an emerging pattern of integrating note.com automation with AI assistants.
- The oasis-article library may work in local (non-CI) environments where the user can manually handle reCAPTCHA at first login, but this has not been confirmed by the sources found.

### Gaps
- The source code of the Qiita Playwright script was summarized but not fully reproduced in the fetched content. The full script would need to be obtained from the original article.
- The note-post-mcp GitHub repository source code was not directly accessible for review.


## How do you handle note.com's rich text editor?

### Takeaway
note.com's editor uses a standard `contenteditable` div with `role="textbox"`. Automation scripts interact with it by clicking to focus and then typing keystrokes or pasting from the clipboard. No source confirmed the specific editor framework (ProseMirror, Tiptap, Draft.js, etc.) that note.com uses internally.

### Cited Findings
- The body editor is targeted with the selector `div[contenteditable="true"][role="textbox"]`. The script clicks it to focus, then uses `page.keyboard.type()` to enter text character by character. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- An alternative method uses clipboard paste: copy content to the system clipboard (e.g., `pbcopy` on macOS), then trigger paste with `Meta+v` keyboard shortcut. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- If the body text contains a URL, pressing Enter after typing it triggers note.com's automatic link expansion/embed feature. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- note.com's frontend was originally built with AngularJS, then migrated to Nuxt.js around 2018. Newer features were built with Next.js, and shared components used Svelte. — [Speaker Deck: noteをNuxt.jsで再構築した話](https://speakerdeck.com/fukuiretu/notewonuxt-dot-jsdezai-gou-zhu-sitahua)
- No source confirmed note.com's specific rich text editor library. ProseMirror, Tiptap, and Draft.js are common choices for similar platforms, but note.com's choice is not publicly documented. — General search results

### Inferences
- Since the editor uses `contenteditable`, the clipboard-paste approach may better preserve intended formatting compared to character-by-character typing, which produces only plain text.
- The lack of documentation about note.com's editor internals suggests the editor implementation is not publicly shared and may be a custom solution.
- For inserting rich content (bold, headers, lists), one would likely need to use keyboard shortcuts (Ctrl+B for bold, etc.) or paste HTML content, but neither approach is documented in the sources found.

### Gaps
- The specific editor framework used by note.com (ProseMirror, Tiptap, Draft.js, Lexical, or custom) could not be confirmed from any source.
- How note.com handles pasted Markdown or HTML content (what gets converted, what gets stripped) is not documented.
- Methods for inserting formatted rich text (headings, bold, lists, code blocks) via automation are not covered in any source found.


## What are best practices for handling authentication persistence?

### Takeaway
The standard approach is to use Playwright's `storageState` feature to save and reload cookies and localStorage from an authenticated browser session. The initial authentication must be done manually (or semi-manually with `playwright codegen`), and the saved state file must be treated as a sensitive credential.

### Cited Findings
- The recommended authentication flow: (1) run `playwright codegen --save-storage auth.json` to open a browser, (2) manually log in to note.com, (3) the session state (cookies + localStorage) is saved to the JSON file. This file is then loaded in automation scripts via `browser.newContext({ storageState: 'auth.json' })`. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- The storageState file contains sensitive authentication data and must not be committed to Git. The uravation article explicitly warns about this. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- The Qiita script loads storageState from a configurable path (default `/home/node/data/auth/note.json`) and exits with an error if the file is missing, rather than attempting to log in. — [Qiita](https://qiita.com/akiraak/items/0b7de8642cbf72d81271)
- When the saved session expires, human intervention is required to re-authenticate. No automated session refresh mechanism is documented. — [uravation](https://uravation.com/media/claude-code-note-auto-post/)
- For Selenium-based approaches, the `oasis-article` library stores credentials in a `.env` file, but this approach runs into reCAPTCHA issues in headless environments. — [Zenn: 開発日記 No.105](https://zenn.dev/centervil/articles/2025-06-13_105_dev-diary)

### Inferences
- A monitoring mechanism should be implemented to detect session expiration (e.g., checking for redirect to login page) and alert the user to re-authenticate.
- For CI/CD pipelines, the storageState file would need to be stored as a secret and refreshed periodically. The feasibility of this in fully automated pipelines is limited by the manual re-authentication requirement.
- Cookie-based session persistence is inherently fragile for long-running automation and should be treated as a "best effort" solution requiring periodic human maintenance.

### Gaps
- The exact session duration (cookie TTL) for note.com is not documented in any source found.
- Whether note.com invalidates sessions based on IP changes or user-agent changes is unknown.
- No source described a method for programmatically detecting that a saved session has expired before attempting to use it.


## Appendix: Key Selectors Reference (from sources, may be outdated)

| Element | Selector | Source |
|---|---|---|
| Title textarea | `textarea[placeholder*="タイトル"]` or `[data-placeholder="タイトル"]` | Qiita, uravation |
| Body editor | `div[contenteditable="true"][role="textbox"]` or `[contenteditable="true"]` | Qiita, uravation |
| Add image button | `button[aria-label="画像を追加"]` | Qiita |
| Upload image button | `button:has-text("画像をアップロード")` | Qiita |
| Crop dialog | `div[role="dialog"]` with `[data-testid="cropper"]` | Qiita |
| Change image button | `button[aria-label="画像を変更"]` | Qiita |
| Tag input | `input[placeholder*="ハッシュタグ"]` or `input[role="combobox"]` | Qiita |
| Draft save button | `button:has-text("下書き保存")` or `[aria-label*="下書き保存"]` | Qiita |
| Proceed to publish | `button:has-text("公開に進む")` | Qiita |
| Final publish button | `button:has-text("投稿する")` | Qiita |

**Warning**: These selectors are from blog posts dated 2025 and may break at any time due to note.com UI updates. Always verify with `playwright codegen` before relying on them.
