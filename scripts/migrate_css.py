#!/usr/bin/env python3
"""Migrate web templates: unify CSS variables and remove duplicated blocks."""

from __future__ import annotations

import re
from pathlib import Path

TEMPLATE_DIR = Path(__file__).resolve().parent.parent / "erpextra_website/erpextra_website/web_template"

# Map template-specific suffixes to global token names.
SUFFIX_MAP = {
    "bg": "bg",
    "bg-2": "bg-alt",
    "bg-alt": "bg-alt",
    "card": "surface",
    "surf": "surface",
    "surface": "surface",
    "surf2": "surface-2",
    "surface-2": "surface-2",
    "surface-strong": "surface-2",
    "panel": "surface-elevated",
    "brd": "border",
    "border": "border",
    "brd2": "border-2",
    "border-2": "border-2",
    "border-strong": "border-2",
    "border-hover": "border-2",
    "txt": "text",
    "text": "text",
    "txt2": "text-soft",
    "text2": "text-soft",
    "text-soft": "text-soft",
    "soft": "text-soft",
    "txt3": "text-faint",
    "text3": "text-faint",
    "text-faint": "text-faint",
    "faint": "text-faint",
    "acc": "accent",
    "accent": "accent",
    "acc-2": "accent-2",
    "accent-2": "accent-2",
    "tag": "tag-bg",
    "acc-glow": "accent-glow",
    "accent-glow": "accent-glow",
    "shadow": "shadow",
    "btn-text": "on-accent",
    "primary-text": "on-accent",
    "tab-active-txt": "on-accent",
    "icon-bg": "icon-bg",
    "grid": "grid",
    "surf-hover": "surface-2",
    "surface-hover": "surface-2",
}

THEME_BLOCK_RE = re.compile(
    r"(?:/\*[^*]*\*/\s*)?"
    r"(?::root\s*,?\s*)?\[data-erp-theme=\"(?:dark|light)\"\]\s*\{[^}]*\}\s*",
    re.MULTILINE | re.DOTALL,
)

ROOT_BLOCK_RE = re.compile(
    r":root\s*,?\s*\[data-erp-theme=\"dark\"\]\s*\{[^}]*\}\s*",
    re.MULTILINE | re.DOTALL,
)

VAR_RE = re.compile(r"--erp-([a-z0-9]+)-([a-z0-9-]+)")

SHARED_RULE_PREFIXES = (
    ".erp-section {",
    ".erp-container {",
    ".erp-title {",
    ".erp-desc {",
    ".erp-tag {",
    ".erp-btn {",
    ".erp-btn-primary {",
    ".erp-btn-primary:hover {",
    ".erp-btn-outline {",
    ".erp-btn-outline:hover {",
    ".erp-btn-secondary {",
    ".erp-btn-secondary:hover {",
)

THEME_SCRIPT_RE = re.compile(
    r"<script>\s*\(function\s*\(\)\s*\{[^<]*?"
    r"(?:localStorage\.getItem\(['\"]erpextra-theme['\"]\)|applyTheme)[^<]*?"
    r"\}\)\(\);\s*</script>\s*",
    re.DOTALL,
)

NAVBAR_SCRIPT_MARKERS = ("erpNavShell", "getItem('erpextra-theme');if")

REVEAL_OBSERVER_SCRIPT_RE = re.compile(
    r"<script>\s*\(function\s*\(\)\s*\{[^<]*?IntersectionObserver[^<]*?\}\)\(\);\s*</script>\s*",
    re.DOTALL,
)


def map_variable(prefix: str, suffix: str) -> str | None:
    if prefix in ("accent", "border", "text", "bg", "card", "surface"):
        mapped = SUFFIX_MAP.get(suffix)
        if mapped:
            return f"--erp-{mapped}"
        return f"--erp-{suffix}"
    mapped = SUFFIX_MAP.get(suffix)
    if mapped:
        return f"--erp-{mapped}"
    return None


def replace_variables(content: str) -> str:
    def repl(match: re.Match[str]) -> str:
        prefix, suffix = match.group(1), match.group(2)
        new_var = map_variable(prefix, suffix)
        return new_var if new_var else match.group(0)

    return VAR_RE.sub(repl, content)


def strip_theme_blocks(css: str) -> str:
    prev = None
    while prev != css:
        prev = css
        css = ROOT_BLOCK_RE.sub("", css)
        css = THEME_BLOCK_RE.sub("", css)
    return css


def strip_shared_rules(css: str) -> str:
    """Remove top-level shared component rules already in components.css."""
    lines = css.splitlines()
    out: list[str] = []
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if any(stripped.startswith(p) for p in SHARED_RULE_PREFIXES):
            brace_depth = stripped.count("{") - stripped.count("}")
            i += 1
            while i < len(lines) and brace_depth > 0:
                brace_depth += lines[i].count("{") - lines[i].count("}")
                i += 1
            continue
        out.append(line)
        i += 1
    return "\n".join(out)


def clean_style_block(style: str) -> str:
    style = strip_theme_blocks(style)
    style = strip_shared_rules(style)
    style = re.sub(r"\n{3,}", "\n\n", style)
    return style.strip()


def process_style_tags(content: str) -> str:
    def repl(match: re.Match[str]) -> str:
        inner = match.group(1)
        cleaned = clean_style_block(inner)
        if not cleaned:
            return ""
        return f"<style>\n{cleaned}\n</style>"

    return re.sub(r"<style>(.*?)</style>", repl, content, flags=re.DOTALL)


def _should_keep_script(match: re.Match[str]) -> bool:
    block = match.group(0)
    return any(marker in block for marker in NAVBAR_SCRIPT_MARKERS)


def remove_duplicate_scripts(content: str) -> str:
    content = THEME_SCRIPT_RE.sub(
        lambda m: m.group(0) if _should_keep_script(m) else "",
        content,
    )
    content = REVEAL_OBSERVER_SCRIPT_RE.sub("", content)
    return content


def add_data_reveal(content: str) -> str:
    """Add data-reveal to common header elements that use .visible pattern."""
    content = re.sub(
        r'class="(erp-[a-z]+-header)"([^>]*?)>',
        lambda m: f'class="{m.group(1)}" data-reveal{m.group(2)}>'
        if "data-reveal" not in m.group(0)
        else m.group(0),
        content,
    )
    return content


def migrate_file(path: Path) -> tuple[int, int]:
    original = path.read_text()
    updated = original
    updated = replace_variables(updated)
    updated = process_style_tags(updated)
    updated = remove_duplicate_scripts(updated)
    updated = re.sub(r"\n{3,}", "\n\n", updated)

    before_lines = len(original.splitlines())
    after_lines = len(updated.splitlines())

    if updated != original:
        path.write_text(updated)

    return before_lines, after_lines


def main() -> None:
    total_before = 0
    total_after = 0
    for path in sorted(TEMPLATE_DIR.glob("*/*.html")):
        before, after = migrate_file(path)
        total_before += before
        total_after += after
        print(f"{path.name}: {before} -> {after} lines ({before - after:+d})")

    print(f"\nTotal: {total_before} -> {total_after} lines ({total_before - total_after:+d})")


if __name__ == "__main__":
    main()
