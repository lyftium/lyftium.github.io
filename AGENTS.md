# lyftium.github.io — Agent Guide

Static portfolio website (`index.html`, `vericad.html`, `llms.txt`, `sitemap.xml`) published via GitHub Pages under `@lyftium`.

## Files & Verification CLI

| File | Role |
|---|---|
| `index.html` | Primary Applied AI Engineer / Data Scientist portfolio index (light + dark mode) |
| `vericad.html` | VERICAD 2D/3D CAD walkthrough anchored to public NASA & NIST fixtures |
| `gollamc.html` | `noindex` redirect page preserving legacy URL compatibility |
| `sitemap.xml` / `robots.txt` / `llms.txt` | Crawler & LLM discovery indexes |
| `scripts/verify_site.py` | Cold-start HTML tag/link/dark-mode/XML/privacy verifier |

## Verification Command

```bash
python3 scripts/verify_site.py --out /tmp/lyftium_site_proof
```

## Non-Negotiable Constraints

- **Stay anonymous under `@lyftium`:** Never publish real names, proprietary drawing numbers, or private repository details.
- **Public evidence parity:** Metrics and claims on `index.html` and `vericad.html` must stay aligned with tracked results in VERICAD (`https://github.com/lyftium/VERICAD`) and the profile README (`https://github.com/lyftium/lyftium`).
- **Keep Pages static & valid:** Preserve `.nojekyll`, `canonical` links, `@media (prefers-color-scheme: dark)` CSS, and clean HTML5 markup.
