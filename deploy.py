#!/usr/bin/env python3
"""Direct-upload deploy of 2027 Glow-Up & Life OS to Cloudflare Pages
through the Muse Cloudflare connector."""
import base64
import hashlib
import json
import os
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).parent
ACCOUNT_ID = os.environ["CLOUDFLARE_ACCOUNT_ID"]
PROJECT = "2027-glow-up-life-os"
ASSETS = {
    "/index.html": ("index.html", "text/html; charset=utf-8", "html"),
    "/style.css": ("style.css", "text/css; charset=utf-8", "css"),
    "/app.js": ("app.js", "application/javascript; charset=utf-8", "js"),
    "/manifest.webmanifest": ("manifest.webmanifest", "application/manifest+json", "webmanifest"),
    "/icon.svg": ("icon.svg", "image/svg+xml", "svg"),
    "/sw.js": ("sw.js", "application/javascript; charset=utf-8", "js"),
}

payload = []
manifest = {}
for url_path, (filename, content_type, ext) in ASSETS.items():
    b64 = base64.b64encode((HERE / filename).read_bytes()).decode()
    asset_hash = hashlib.sha256((b64 + ext).encode()).hexdigest()[:32]
    manifest[url_path] = asset_hash
    payload.append({"key": asset_hash, "value": b64,
                    "metadata": {"contentType": content_type}, "base64": True})

def run_code(code):
    proc = subprocess.run(
        ["/opt/hatch/bin/cloudflare", "execute", "--arguments-json",
         json.dumps({"account_id": ACCOUNT_ID, "code": code})],
        capture_output=True, text=True, timeout=600)
    print(proc.stdout)
    if proc.returncode != 0:
        print(proc.stderr, file=sys.stderr)
        sys.exit(proc.returncode)
    return proc.stdout

UPLOAD = """
async () => {
  const item = __ITEM__;
  const token = await cloudflare.request({ method: "GET",
    path: `/accounts/${accountId}/pages/projects/__PROJECT__/upload-token` });
  const jwt = token.result.jwt;
  const assetCall = async (path, body) => {
    const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
      body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false)
      throw new Error(`${path} HTTP ${res.status}: ${JSON.stringify(data).slice(0, 400)}`);
    return data;
  };
  const missing = await assetCall("/pages/assets/check-missing", { hashes: [item.key] });
  if ((missing.result || []).includes(item.key))
    await assetCall("/pages/assets/upload", [item]);
  await assetCall("/pages/assets/upsert-hashes", { hashes: [item.key] });
  return { uploaded: item.key };
}
"""

for item in payload:
    run_code(UPLOAD.replace("__ITEM__", json.dumps(item)).replace("__PROJECT__", PROJECT))

DEPLOY = """
async () => {
  const form = new FormData();
  form.append("manifest", JSON.stringify(__MANIFEST__));
  form.append("branch", "main");
  form.append("commit_message", "2027 Glow-Up & Life OS - pusat pengingat web + PWA");
  const deployment = await cloudflare.request({ method: "POST",
    path: `/accounts/${accountId}/pages/projects/__PROJECT__/deployments`, body: form });
  const r = deployment.result || {};
  return { id: r.id, url: r.url, environment: r.environment,
           latest_stage: r.latest_stage, created_on: r.created_on };
}
"""
run_code(DEPLOY.replace("__MANIFEST__", json.dumps(manifest)).replace("__PROJECT__", PROJECT))
