#!/usr/bin/env bash
# Deploy the LINE recommended-jobs LP (main:docs/line) to Cloudflare Pages
# project fs-kansai-line without the asset-upload step: both pages are
# embedded in a _worker.js (Pages advanced mode) and sent in one request.
# Needs a Cloudflare API token with Pages Edit (sent as Authorization: Bearer,
# or injected by the session proxy) and CF_ACCOUNT_ID.
# Usage: CF_ACCOUNT_ID=... [CF_API_TOKEN=...] scripts/deploy_line_lp.sh [git-ref]
set -euo pipefail
REF="${1:-origin/main}"
: "${CF_ACCOUNT_ID:?set CF_ACCOUNT_ID}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git show "$REF:docs/line/index.html" > "$TMP/index.html"
git show "$REF:docs/line/other.html" > "$TMP/other.html"
python3 - "$TMP" <<'PY'
import json, sys
d = sys.argv[1]
idx = open(d + "/index.html", encoding="utf-8").read()
oth = open(d + "/other.html", encoding="utf-8").read()
js = """// Generated from docs/line (index.html, other.html). Serves the LINE LP pages.
const PAGES = { "/": %s, "/other": %s };
PAGES["/index.html"] = PAGES["/index"] = PAGES["/"];
PAGES["/other.html"] = PAGES["/other"];
export default {
  async fetch(request) {
    const body = PAGES[new URL(request.url).pathname];
    if (body === undefined) return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
    return new Response(body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "x-content-type-options": "nosniff" } });
  }
};
""" % (json.dumps(idx, ensure_ascii=False), json.dumps(oth, ensure_ascii=False))
open(d + "/_worker.js", "w", encoding="utf-8").write(js)
PY
AUTH=(); [ -n "${CF_API_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer $CF_API_TOKEN")
curl -sS -X POST "${AUTH[@]}" \
  "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/pages/projects/fs-kansai-line/deployments" \
  --form-string 'manifest={}' --form-string 'branch=main' \
  --form-string "commit_message=deploy $(git rev-parse --short "$REF")" \
  -F "_worker.js=@$TMP/_worker.js;filename=_worker.js;type=application/javascript" \
  | python3 -c "import sys,json;d=json.load(sys.stdin);print('success' if d['success'] else d['errors'], (d.get('result') or {}).get('url',''))"
