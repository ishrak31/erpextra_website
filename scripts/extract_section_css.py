#!/usr/bin/env python3
"""Extract inline <style> blocks from web templates into cacheable section CSS."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_DIR = ROOT / "erpextra_website/erpextra_website/web_template"
SECTIONS_DIR = ROOT / "erpextra_website/public/css/sections"
BUNDLE_PATH = ROOT / "erpextra_website/public/css/sections.css"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from migrate_css import clean_style_block  # noqa: E402

STYLE_RE = re.compile(r"<style>(.*?)</style>", re.DOTALL)

FONT_REPLACEMENTS = (
    (r"font-family:\s*['\"]Inter['\"][^;]*;", "font-family: var(--erp-font-body);"),
    (r"font-family:\s*['\"]DM Sans['\"][^;]*;", "font-family: var(--erp-font-body);"),
    (
        r"font-family:\s*['\"]IBM Plex Sans['\"],\s*['\"]Inter['\"][^;]*;",
        "font-family: var(--erp-font-display);",
    ),
    (
        r"font-family:\s*['\"]Inter['\"],\s*-apple-system[^;]*;",
        "font-family: var(--erp-font-body);",
    ),
)

# Static info cards: border/color hover only (no lift).
STATIC_CARD_HOVER_FIXES = (
    (
        ".erp-why-card:hover",
        re.compile(
            r"(\.erp-why-card:hover\s*\{[^}]*?)transform:\s*translateY\([^)]+\)\s*!important;\s*",
            re.DOTALL,
        ),
        r"\1",
    ),
    (
        ".erp-pc-card:hover",
        re.compile(r"(\.erp-pc-card:hover\s*\{[^}]*?)transform:\s*translateY\([^)]+\);\s*"),
        r"\1",
    ),
)


def normalize_css(css: str, template_name: str) -> str:
    for pattern, replacement in FONT_REPLACEMENTS:
        css = re.sub(pattern, replacement, css)

    if template_name in ("why_erpextra", "platform_cards"):
        for _, pattern, replacement in STATIC_CARD_HOVER_FIXES:
            css = pattern.sub(replacement, css)

    return css.strip()


def extract_from_template(path: Path) -> str | None:
    content = path.read_text(encoding="utf-8")
    matches = STYLE_RE.findall(content)
    if not matches:
        return None

    combined = "\n\n".join(clean_style_block(block) for block in matches)
    combined = normalize_css(combined, path.parent.name)
    if not combined:
        return None

    new_content = STYLE_RE.sub("", content)
    new_content = re.sub(r"\n{3,}", "\n\n", new_content)
    path.write_text(new_content, encoding="utf-8")
    return combined


def rebundle() -> None:
    parts = [
        "/* ERPEXTRA section styles — extracted from web templates. Re-run scripts/extract_section_css.py */\n"
    ]
    for path in sorted(SECTIONS_DIR.glob("*.css")):
        parts.append(path.read_text(encoding="utf-8"))
    BUNDLE_PATH.write_text("\n\n".join(parts) + "\n", encoding="utf-8")


def main() -> None:
    SECTIONS_DIR.mkdir(parents=True, exist_ok=True)

    bundle_parts: list[str] = [
        "/* ERPEXTRA section styles — extracted from web templates. Do not edit templates' <style> blocks; re-run scripts/extract_section_css.py */\n"
    ]
    total_in = 0
    total_out = 0

    for path in sorted(TEMPLATE_DIR.glob("*/*.html")):
        original_len = len(path.read_text(encoding="utf-8"))
        css = extract_from_template(path)
        if not css:
            continue

        name = path.parent.name
        section_file = SECTIONS_DIR / f"{name}.css"
        header = f"/* ── {name} ─────────────────────────────────────────────── */\n"
        section_file.write_text(header + css + "\n", encoding="utf-8")
        bundle_parts.append(header + css)

        new_len = len(path.read_text(encoding="utf-8"))
        total_in += original_len
        total_out += new_len
        print(f"{name}: {original_len - new_len:+d} bytes from HTML -> {section_file.name}")

    BUNDLE_PATH.write_text("\n\n".join(bundle_parts) + "\n", encoding="utf-8")
    print(f"\nBundle: {BUNDLE_PATH} ({BUNDLE_PATH.stat().st_size / 1024:.1f} KB)")
    print(f"HTML reduced by {(total_in - total_out) / 1024:.1f} KB across templates")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "--rebundle":
        SECTIONS_DIR.mkdir(parents=True, exist_ok=True)
        rebundle()
        print(f"Rebundled {BUNDLE_PATH} ({BUNDLE_PATH.stat().st_size / 1024:.1f} KB)")
    else:
        main()
