"""Serveur local Myrte V3 + stockage disque automatique des retours dans .local-feedback/."""

from __future__ import annotations

import argparse
import base64
from datetime import datetime
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import sys

REPO_ROOT = Path(__file__).resolve().parents[1]
DIST_DIR = REPO_ROOT / "apps" / "prototype" / "dist"
FEEDBACK_DIR = REPO_ROOT / ".local-feedback"
IMAGES_DIR = FEEDBACK_DIR / "images"
MAX_BODY_BYTES = 8 * 1024 * 1024


def _safe_id(raw: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", raw or "")
    return cleaned or f"fb-{int(datetime.now().timestamp())}"


def _write_local_feedback(payload: dict) -> str:
    FEEDBACK_DIR.mkdir(parents=True, exist_ok=True)
    IMAGES_DIR.mkdir(parents=True, exist_ok=True)

    kind = payload.get("kind") or "feedback"
    record = payload.get("record") or {}
    rec_id = _safe_id(str(record.get("id", "")))

    shot_data_url = record.get("screenshot_data_url")
    shot_rel = ""
    if isinstance(shot_data_url, str):
        m = re.match(r"^data:image/(png|webp|jpeg);base64,(.+)$", shot_data_url, re.I)
        if m:
            ext = "webp" if m.group(1).lower() == "webp" else "png"
            img_name = f"{rec_id}.{ext}"
            (IMAGES_DIR / img_name).write_bytes(base64.b64decode(m.group(2)))
            shot_rel = f"images/{img_name}"

    clean_record = {k: v for k, v in record.items() if k != "screenshot_data_url"}
    if shot_rel:
        clean_record["screenshot_file"] = shot_rel
    clean_record["kind"] = kind

    json_path = FEEDBACK_DIR / "retours.json"
    existing: list[dict] = []
    if json_path.exists():
        try:
            loaded = json.loads(json_path.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                existing = loaded
        except Exception:
            existing = []

    updated = [clean_record] + [item for item in existing if item.get("id") != clean_record.get("id")]
    json_path.write_text(json.dumps(updated, indent=2, ensure_ascii=False), encoding="utf-8")

    md_blocks: list[str] = [
        "# Retours maquette Myrte (enregistrés en local)",
        "",
        f"> Dossier ignoré par Git · Mis à jour le {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} · Total : {len(updated)}",
        "",
        "---",
        "",
    ]
    for item in updated:
        item_kind = item.get("kind", "feedback")
        if item_kind == "survey":
            md_blocks.append(
                "\n".join(
                    [
                        f"### [AVIS 3 MIN] {item.get('tester_name') or 'Anonyme'} (`{item.get('id', '')}`)",
                        f"- **Date :** {str(item.get('createdAt', ''))[:19]} | **Support :** {item.get('device_used', '')} | **Cercle :** {item.get('tester_circle', '')}",
                        f"- **Clarté :** {item.get('clarity_score', '?')}/5 | **Plan B :** {item.get('plan_b_score', '?')}/5 | **Sankey :** {item.get('sankey_readability', '')}",
                        f"- **À garder P0 :** {item.get('must_keep_p0') or '—'}",
                        f"- **À simplifier :** {item.get('to_simplify_p1') or '—'}",
                        f"- **Commentaire libre :** {item.get('free_comment') or '—'}",
                    ]
                )
            )
        else:
            tag = "BUG" if item.get("feedback_type") == "bug" else "IDEE"
            lines = [
                f"### [{tag}] {item.get('title') or 'Sans titre'} (`{item.get('id', '')}`)",
                f"- **Date :** {str(item.get('createdAt', ''))[:19]} | **Auteur :** {item.get('tester_name') or 'Anonyme'} | **Gravité :** {item.get('severity') or '—'}",
                f"- **Écran & cible :** {item.get('target_breadcrumb') or item.get('target_screen', '')}",
                f"- **Description :** {item.get('description') or '—'}",
            ]
            if item.get("details"):
                lines.append(f"- **Précisions :** {item['details']}")
            if item.get("screenshot_file"):
                lines.append(f"- **Capture locale :** `{item['screenshot_file']}`")
            diag = item.get("diagnostics") or {}
            if diag.get("errors"):
                lines.append(f"- **Erreurs JS :** {' | '.join(diag['errors'])}")
            if diag.get("networkFailures"):
                lines.append(f"- **Erreurs HTTP :** {' | '.join(diag['networkFailures'])}")
            md_blocks.append("\n".join(lines))
        md_blocks.append("\n---\n")

    md_path = FEEDBACK_DIR / "retours.md"
    md_path.write_text("\n".join(md_blocks), encoding="utf-8")
    return ".local-feedback/retours.md"


class PrototypeHandler(SimpleHTTPRequestHandler):
    def log_message(self, fmt: str, *args: object) -> None:
        return

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()

    def do_POST(self) -> None:
        if self.path != "/__local-feedback":
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY_BYTES:
            self.send_error(HTTPStatus.BAD_REQUEST)
            return
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self.send_error(HTTPStatus.BAD_REQUEST)
            return
        saved_file = _write_local_feedback(payload)
        body = json.dumps({"ok": True, "file": saved_file}).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        clean_path = self.path.split("?", 1)[0].lstrip("/")
        candidate = DIST_DIR / clean_path
        if clean_path and not candidate.exists():
            in_demo_app = clean_path.startswith("demo-app/")
            self.path = "/demo-app/index.html" if in_demo_app else "/index.html"
        super().do_GET()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=5175)
    args = parser.parse_args()
    if not (DIST_DIR / "index.html").exists():
        print("Build introuvable dans apps/prototype/dist", file=sys.stderr)
        return 1
    handler = partial(PrototypeHandler, directory=str(DIST_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    print(f"[Myrte] Maquette locale prête sur http://127.0.0.1:{args.port} (retours -> .local-feedback/retours.md)")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
