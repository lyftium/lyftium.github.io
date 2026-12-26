# lyftium.github.io — Agent Guide

Static portfolio website (`index.html`, `vericad.html`, `llms.txt`, `sitemap.xml`) published via GitHub Pages under `@lyftium`.

## Files & Verification CLI

| File | Role |
|---|---|
| `index.html` | English hiring homepage. French version in `fr.html` |
| `projects.html` | Interactive tracking preview and project filters |
| `experiments.html` | Detailed experiments with a link to `RESULTS.md` |
| `vericad.html` | VERICAD local on-prem drawing checks for aerospace and mechanical drawings |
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
