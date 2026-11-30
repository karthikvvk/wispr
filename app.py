"""Bol Seva - voice navigator prototype (Vercel + Streamlit host).

The whole experience lives in stage.html (one full-viewport component):
iframe "browser" + minimised voice bar/popup.
Speech-to-text and text-to-speech use the browser's Web Speech API.
The transcript goes to OpenRouter, which routes the path tree in path.json and returns {id, path, speech}.
"""
from http.server import BaseHTTPRequestHandler
import json
import os
from pathlib import Path

BASE = Path(__file__).resolve().parent

try:
    from dotenv import load_dotenv

    load_dotenv(BASE / ".env")
except ImportError:
    pass


def load_catalog() -> list[dict]:
    """Flatten the path.json tree while preserving parent/child links and depth."""
    raw = (BASE / "path.json").read_text(encoding="utf-8").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1].rsplit("```", 1)[0].strip()
    tree = json.loads(raw)
    entries: list[dict] = []

    def walk(node: dict, parent_id: int | None = None, depth: int = 0) -> None:
        for path, info in node.items():
            if not isinstance(info, dict):
                continue
            idx = len(entries)
            entries.append(
                {
                    "id": idx,
                    "path": path,
                    "parent": parent_id,
                    "depth": depth,
                    "description": (info.get("description") or "").strip(),
                    "children": [],
                }
            )
            if parent_id is not None:
                entries[parent_id]["children"].append(idx)
            children = info.get("children")
            if isinstance(children, dict):
                walk(children, idx, depth + 1)

    walk(tree)
    return entries


def build_html() -> str:
    """Build the full stage.html page with runtime config injected."""
    config = {
        "key": os.getenv("OPENROUTER_API_KEY", ""),
        "model": os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
        "home": "/",
        "catalog": load_catalog(),
    }
    demo_path = BASE / "eb_autofill_demo.js"
    demo_js = demo_path.read_text(encoding="utf-8") if demo_path.exists() else ""
    html = (BASE / "stage.html").read_text(encoding="utf-8")
    # "</" escaped so nothing in injected scripts or JSON can close the script tag early.
    html = html.replace("__CONFIG__", json.dumps(config).replace("</", "<\\/"))
    return html.replace("__DEMO_MODULE__", demo_js.replace("</", "<\\/"))


class handler(BaseHTTPRequestHandler):
    """Vercel Python serverless entrypoint serving stage.html."""

    def do_GET(self) -> None:
        body = build_html().encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def _running_in_streamlit() -> bool:
    try:
        from streamlit.runtime.scriptrunner import get_script_run_ctx

        return get_script_run_ctx() is not None
    except Exception:
        return False


def _run_streamlit() -> None:
    import streamlit as st
    import streamlit.components.v1 as components

    st.set_page_config(page_title="Bol Seva", layout="wide", initial_sidebar_state="collapsed")
    st.markdown(
        """
        <style>
          header, footer, #MainMenu, [data-testid="stToolbar"],
          [data-testid="stDecoration"], [data-testid="stStatusWidget"] {display:none !important}
          .stApp {background:#191919}
          .block-container {padding:0 !important; max-width:100% !important}
          [data-testid="stVerticalBlock"] {gap:0 !important}
          iframe[srcdoc] {height:100vh !important; display:block; border:0}
        </style>
        """,
        unsafe_allow_html=True,
    )
    components.html(build_html(), height=900, scrolling=False)


if _running_in_streamlit():
    _run_streamlit()
elif __name__ == "__main__":
    from http.server import HTTPServer

    port = int(os.getenv("PORT", "3000"))
    srv = HTTPServer(("0.0.0.0", port), handler)
    print(f"Bol Seva running at http://0.0.0.0:{port}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
