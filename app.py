"""Bol Seva - voice navigator prototype (Streamlit host).

The whole experience lives in stage.html (one full-viewport component):
iframe "browser" + minimised voice bar/popup.
Speech-to-text and text-to-speech use the browser's Web Speech API.
The transcript goes to OpenRouter, which routes the path tree in path.json and returns {id, path, speech}.
"""
import json
import os
from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components
from dotenv import load_dotenv

BASE = Path(__file__).parent
load_dotenv(BASE / ".env")

st.set_page_config(page_title="Bol Seva", layout="wide", initial_sidebar_state="collapsed")

# Strip Streamlit chrome so the stage fills the window.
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


catalog = load_catalog()

config = {
    "key": os.getenv("OPENROUTER_API_KEY", ""),
    "model": os.getenv("OPENROUTER_MODEL", "openai/gpt-4o-mini"),
    "home": "/",
    "catalog": catalog,
}

html = (BASE / "stage.html").read_text(encoding="utf-8")
# "</" escaped so nothing in the JSON can close the script tag early.
html = html.replace("__CONFIG__", json.dumps(config).replace("</", "<\\/"))

components.html(html, height=900, scrolling=False)
