#!/usr/bin/env python3
"""Cold-start HTML, sitemap, link, dark-mode, and privacy verifier for lyftium-site."""

from __future__ import annotations

import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from typing import Any
import xml.etree.ElementTree as ET

REPO_ROOT = Path(__file__).resolve().parent.parent

_VOID_TAGS = {
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
}

_FIXTURE_REGEX = re.compile(
    "|".join(
        [
            r"\b" + "NA" + "SA" + r"\b",
            r"\b" + "NI" + "ST" + r"\b",
            r"\b" + "GS" + "FC" + r"\b",
            r"\b" + "CT" + "C" + r"\b",
            "na" + "sa-p092",
            "ni" + "st_ctc",
            "GS" + "FC-X-673",
        ]
    ),
    re.IGNORECASE,
)

_SCAN_SUFFIXES = {".html", ".md", ".txt", ".xml", ".yml", ".yaml", ".py"}


class _PageInspector(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.errors: list[str] = []
        self.title_chunks: list[str] = []
        self._in_title = False
        self.canonicals: list[str] = []
        self.descriptions: list[str] = []
        self.robots_directives: list[str] = []
        self.local_refs: list[str] = []
        self.styles: list[str] = []
        self._in_style = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        if tag == "title":
            self._in_title = True
        elif tag == "style":
            self._in_style = True
        elif tag == "link":
            rel = {token.lower() for token in attr_map.get("rel", "").split()}
            href = attr_map.get("href", "")
            if "canonical" in rel and href:
                self.canonicals.append(href)
            if href and not href.startswith(("http://", "https://", "mailto:", "#")):
                self.local_refs.append(href)
        elif tag == "meta":
            name = attr_map.get("name", "").lower()
            content = attr_map.get("content", "")
            if name == "description" and content:
                self.descriptions.append(content)
            elif name == "robots" and content:
                self.robots_directives.append(content)
        elif tag in ("a", "img", "script"):
            ref = attr_map.get("href" if tag == "a" else "src", "")
            if ref and not ref.startswith(("http://", "https://", "mailto:", "#", "data:")):
                self.local_refs.append(ref)

        if tag not in _VOID_TAGS:
            self.stack.append(tag)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        tag_l = tag.lower()
        if tag_l not in _VOID_TAGS and self.stack and self.stack[-1] == tag_l:
            self.stack.pop()

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if tag == "title":
            self._in_title = False
        elif tag == "style":
            self._in_style = False
        if tag in _VOID_TAGS:
            return
        if not self.stack or self.stack[-1] != tag:
            self.errors.append(f"Mismatched closing </{tag}> (stack={self.stack[-3:]})")
            if tag in self.stack:
                while self.stack and self.stack[-1] != tag:
                    self.stack.pop()
                if self.stack:
                    self.stack.pop()
        else:
            self.stack.pop()

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_chunks.append(data)
        if self._in_style:
            self.styles.append(data)


def _check_agents_md() -> dict[str, Any]:
    agents_path = REPO_ROOT / "AGENTS.md"
    if not agents_path.is_file():
        return {"ok": False, "error": "AGENTS.md missing"}
    text = agents_path.read_text(encoding="utf-8")
    lines = text.splitlines()
    missing: list[str] = []
    checked: list[str] = []
    for token in re.findall(r"`([^`\n]+)`", text):
        candidate = token.strip().rstrip("/")
        if "/" not in candidate or candidate.startswith(("http://", "https://", "/")):
            continue
        if any(ch in candidate for ch in ("*", "{", "}", " ", "<", ">")):
            continue
        if (REPO_ROOT / candidate).exists():
            checked.append(candidate)
        else:
            missing.append(candidate)
    return {
        "ok": len(lines) <= 60 and not missing,
        "line_count": len(lines),
        "checked_paths": len(checked),
        "missing_paths": missing,
    }


def _check_html_pages() -> dict[str, Any]:
    page_results: dict[str, dict[str, Any]] = {}
    all_ok = True

    for page_name in ("index.html", "fr.html", "projects.html", "agent.html", "vericad.html", "gollamc.html",
                      "experiments.html", "case-tracking.html", "case-design-review.html", "case-cad-repair.html", "demos/vericad/index.html",
                      "demos/tracking/index.html", "demos/cad-repair/index.html", "demos/maintenance-assistant/index.html", "demos/lora-explorer/index.html", "demos/agent-studio/index.html", "demos/perception/index.html", "demos/perception/fusion/index.html", "demos/perception/navigation/index.html", "demos/perception/tracking/index.html", "demos/inspection/index.html", "demos/cad-repair-3d/index.html", "demos/design-review/index.html"):
        path = REPO_ROOT / page_name
        if not path.is_file():
            page_results[page_name] = {"ok": False, "error": "file missing"}
            all_ok = False
            continue
        inspector = _PageInspector()
        inspector.feed(path.read_text(encoding="utf-8"))
        inspector.close()

        broken_refs: list[str] = []
        for ref in inspector.local_refs:
            clean = ref.split("#", 1)[0].split("?", 1)[0]
            if clean == "/":
                target = REPO_ROOT / "index.html"
            else:
                target = (path.parent / clean.lstrip("/")).resolve()
            if not target.exists():
                broken_refs.append(ref)

        title = "".join(inspector.title_chunks).strip()
        style_text = "\n".join(inspector.styles)
        issues = list(inspector.errors)
        if inspector.stack:
            issues.append(f"Unclosed tags: {inspector.stack}")
        if not title:
            issues.append("Empty <title>")
        if len(inspector.canonicals) != 1:
            issues.append(f"Expected 1 canonical link, found {len(inspector.canonicals)}")
        if page_name in ("index.html", "fr.html", "projects.html", "agent.html", "vericad.html"):
            if not inspector.descriptions:
                issues.append("Missing meta description")
            if "@media (prefers-color-scheme: dark)" not in style_text:
                issues.append("Missing dark mode media query")
        elif page_name == "experiments.html" or page_name.startswith("case-"):
            if not inspector.descriptions:
                issues.append("Missing meta description")
            if "@media (prefers-color-scheme: dark)" not in style_text:
                issues.append("Missing dark mode media query")
        elif page_name.startswith("demos/"):
            if not inspector.descriptions:
                issues.append("Missing meta description")
            if page_name == "demos/vericad/index.html" and "@media (prefers-color-scheme: dark)" not in style_text:
                issues.append("Missing dark mode media query")
        elif page_name == "gollamc.html":
            if not any("noindex" in d.lower() for d in inspector.robots_directives):
                issues.append("Missing noindex directive on retired redirect page")
        if broken_refs:
            issues.append(f"Broken local refs: {broken_refs}")

        page_ok = not issues
        if not page_ok:
            all_ok = False
        page_results[page_name] = {
            "ok": page_ok,
            "title": title,
            "local_refs_checked": len(inspector.local_refs),
            "issues": issues,
        }

    return {"ok": all_ok, "pages": page_results}


def _check_sitemap_and_meta() -> dict[str, Any]:
    issues: list[str] = []
    if not (REPO_ROOT / ".nojekyll").is_file():
        issues.append(".nojekyll missing")

    robots_path = REPO_ROOT / "robots.txt"
    if not robots_path.is_file():
        issues.append("robots.txt missing")
    else:
        robots_text = robots_path.read_text(encoding="utf-8")
        if "sitemap.xml" not in robots_text.lower():
            issues.append("robots.txt missing Sitemap directive")

    llms_path = REPO_ROOT / "llms.txt"
    if not llms_path.is_file() or not llms_path.read_text(encoding="utf-8").strip():
        issues.append("llms.txt missing or empty")

    sitemap_path = REPO_ROOT / "sitemap.xml"
    locs: list[str] = []
    if not sitemap_path.is_file():
        issues.append("sitemap.xml missing")
    else:
        try:
            root = ET.fromstring(sitemap_path.read_text(encoding="utf-8"))
            for elem in root.iter():
                if elem.tag.endswith("loc") and elem.text:
                    loc = elem.text.strip()
                    locs.append(loc)
                    if loc.startswith("https://lyftium.github.io/"):
                        rel = loc.removeprefix("https://lyftium.github.io/")
                        target = REPO_ROOT / ("index.html" if rel in ("", "/") else rel)
                        if not target.is_file():
                            issues.append(f"sitemap.xml target missing: {rel}")
        except ET.ParseError as exc:
            issues.append(f"sitemap.xml XML parse error: {exc}")

    return {"ok": not issues and len(locs) >= 2, "sitemap_urls": locs, "issues": issues}


def _check_privacy() -> dict[str, Any]:
    """Privacy check delegated to the hash-based clean-room gate (working tree).

    The gate stores markers only as salted hashes, so this verifier no longer
    carries any identifier list. Output lists paths and opaque marker ids only.
    """
    import subprocess
    import sys

    gate = Path(__file__).resolve().parent / "clean_room_gate.py"
    proc = subprocess.run(
        [sys.executable, str(gate), "--repo", str(REPO_ROOT)],
        capture_output=True,
        text=True,
    )
    hits = [line for line in proc.stdout.splitlines() if line.startswith("FAIL ")]
    # Editorial rule kept from the previous verifier (not a confidential marker).
    for path in sorted(REPO_ROOT.rglob("*")):
        if path.is_file() and ".git" not in path.parts and path.suffix.lower() in {
            ".html", ".md", ".txt", ".xml", ".yml", ".yaml", ".py", ".toml", ".json", ".jsonl", ".svg",
        }:
            if "fail-" + "closed" in path.read_text(encoding="utf-8", errors="ignore").lower():
                hits.append(f"{path.relative_to(REPO_ROOT)} (editorial rule)")
    if proc.returncode not in (0, 1):
        hits.append(f"clean-room gate error (exit {proc.returncode})")
    return {"ok": proc.returncode == 0 and not hits, "matches": hits}


def _check_drawing_example() -> dict[str, Any]:
    """Keep the public assembly example consistent with the claims on both homepages."""
    html = (REPO_ROOT / "vericad.html").read_text(encoding="utf-8")
    data = re.search(r"const parts = (.*?);", html, re.DOTALL)
    if not data:
        return {"ok": False, "error": "Missing drawing example"}
    try:
        rows = json.loads(data.group(1))
        keys = [row["item"] for row in rows]
        count = sum(len(row["points"]) for row in rows)
        different = [row["item"] for row in rows if len(row["points"]) != row["quantity"]]
        ok = (
            keys == list(range(1, 15))
            and count == 19
            and different == [11, 13, 14]
            and rows[12]["quantity"] == 4
            and len(rows[12]["points"]) == 2
        )
    except (KeyError, TypeError, ValueError) as exc:
        return {"ok": False, "error": str(exc)}
    return {"ok": ok, "labels": count, "different_counts": different}


def _check_formation() -> dict[str, Any]:
    """Validate the published recording against the claims on the flight study page."""
    assets = REPO_ROOT / "assets"
    try:
        data = json.loads((assets / "formation.json").read_text(encoding="utf-8"))
        digest = hashlib.sha256((assets / "formation.mp4").read_bytes()).hexdigest()
        frames = data["frames"]
        types = json.loads((assets / "airshow-types.json").read_text(encoding="utf-8"))
        votes = types["votes"]
        ok = (
            digest == data["video"] == types["video"]
            and types["step"] == 15
            and len(types["classes"]) == len(set(types["classes"])) == 5
            and set(votes) == {"1", "2", "3", "4"}
            and all(
                len(votes[str(i)]) == 20
                and votes[str(i)].count("fighter jet") == count
                and votes[str(i)].count("propeller airplane") == 20 - count
                for i, count in enumerate((20, 17, 16, 17), 1)
            )
            and (assets / "formation.webm").stat().st_size > 0
            and len(frames) == 300
            and (data["width"], data["height"], data["fps"]) == (1152, 648, 30)
            and all(len(f["d"]) == 4 and sorted(t[0] for t in f["t"]) == [1, 2, 3, 4]
                    for f in frames)
        )
        return {"ok": ok, "frames": len(frames)}
    except (OSError, KeyError, ValueError, TypeError, IndexError) as exc:
        return {"ok": False, "error": str(exc)}


def _check_pair() -> dict[str, Any]:
    """Pin the 301 paired timestamps and their source units."""
    assets = REPO_ROOT / "assets"
    try:
        raw = (assets / "flight-pair.json").read_bytes()
        data = json.loads(raw)
        a, b = data["tracks"]
        ok = (
            hashlib.sha256(raw).hexdigest() == "aa531fc7dc57c3b3e720b2ebea8863289e812fb71ef4f16ad68bd69ba22e0c0c"
            and data["utc"] == 1512141540
            and data["fields"] == ["latitude", "longitude", "groundspeed", "altitude", "track"]
            and len(a) == len(b) == 301
            and a[180][2:] == [262, 10087, 32] and b[180][2:] == [213, 10075, 337]
            and "Xavier Olive" in (assets / "traffic-license.txt").read_text()
        )
        return {"ok": ok, "paired_seconds": len(a)}
    except (OSError, ValueError, KeyError, IndexError, TypeError) as exc:
        return {"ok": False, "error": str(exc)}


def _check_fusion() -> dict[str, Any]:
    """Keep the study's lightweight comparison in sync with the published replay."""
    def payload(path: str, element: str) -> Any:
        text = (REPO_ROOT / path).read_text(encoding="utf-8")
        script = re.search(rf'<script [^>]*id="{element}"[^>]*>(.*?)</script>', text, re.S)
        if script is None:
            raise ValueError(f"Missing {element} in {path}")
        return json.loads(script.group(1))

    try:
        replay = payload("demos/perception/fusion/index.html", "data")["replays"][:3]
        study = payload("case-tracking.html", "bench-data")
        expected = [[r["modes"][key]["metrics"] for key in ("camera", "fused")] for r in replay]
        labels = ["All sensors", "Camera interruption", "Range outliers and GNSS interruption"]
        ok = (study == expected and [r["scenario"] for r in replay] == labels
              and all(m["reference"] == 710 for row in study for m in row))
        return {"ok": ok, "scenarios": len(study)}
    except (OSError, KeyError, ValueError, TypeError, IndexError) as exc:
        return {"ok": False, "error": str(exc)}


def _check_fixture_names() -> dict[str, Any]:
    hits: list[str] = []
    for path in sorted(REPO_ROOT.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in _SCAN_SUFFIXES:
            continue
        if ".git" in path.parts:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        match = _FIXTURE_REGEX.search(text)
        if match:
            hits.append(f"{path.relative_to(REPO_ROOT)} ({match.group(0)})")
    return {"ok": not hits, "matches": hits}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verify lyftium.github.io static portfolio integrity.")
    parser.add_argument("--out", type=Path, default=Path("/tmp/lyftium_site_proof"))
    args = parser.parse_args(argv)

    checks = {
        "agents_md": _check_agents_md(),
        "html_pages": _check_html_pages(),
        "drawing_example": _check_drawing_example(),
        "airshow_replay": _check_formation(),
        "flight_pair": _check_pair(),
        "fusion_comparison": _check_fusion(),
        "sitemap_and_meta": _check_sitemap_and_meta(),
        "privacy": _check_privacy(),
        "fixture_names": _check_fixture_names(),
    }
    report = {"ok": all(bool(item.get("ok")) for item in checks.values()), "checks": checks}

    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
