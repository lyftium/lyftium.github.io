# lyftium.github.io

Portfolio for `lyftium` — Data scientist & AI engineer · Flexible on location · FR/EN · open to CDI.

[Portfolio](https://lyftium.github.io/) · [One-page PDF](lyftium.pdf) · [GitHub profile](https://github.com/lyftium/lyftium#readme)

## About me

I design aircraft structures in CATIA V5 and use computer vision to make engineering decisions easier to check. I built [VERICAD](vericad.html) to connect drawing callouts with parts lists. I also work on tracking and CPU inference in Python and C++.

- [Inspect a classification error](https://lyftium.github.io/#flight) by selecting **Errors** in the Toronto air show replay.
- [Compare two recorded flights](https://lyftium.github.io/#telemetry) in ground-speed knots and feet. This French flight record is separate from the air show. [Data and methods](FLIGHT.md).
- [Try the frame budget](https://lyftium.github.io/experiments.html#frame-budget) to see the latency and missed detections behind the model choice.

## Portfolio structure

[English](index.html) and [French](fr.html) lead with [VERICAD](vericad.html) and four engineering studies. [Projects](projects.html) keeps the interactive demos and case studies. [Experiments](experiments.html) contains the measured comparisons and links to [results and limits](RESULTS.md).

The [React retriever comparison](agent.html#retrievers) uses a local snapshot of the [SciFact test results](https://github.com/lyftium/agent-gateway-stack/blob/main/results/scifact-rag-eval.json). Rebuild the static bundle with `cd ui && npm ci && npm run build`. No API credentials are required. React and React DOM are distributed under [MIT](ui/LICENSE-react.txt).

Airport photograph by Richard Bartz (Makro Freak), [source and author](https://commons.wikimedia.org/wiki/File:Munich_Airport_plane_handling_at_sunset.jpg), [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/). The overlay and crop use the same license. The [flight replay](FLIGHT.md) uses a Toronto air show recording by Lucastphotography ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), resized and transcoded with optional tracking overlays. Geist is bundled under its [font license](assets/geist-license.txt).

## Selected demonstrations

Start with [item 13](vericad.html), [open the workbench screenshots](vericad.html#interface) or [edit a drawing](demos/vericad/index.html). The public examples use recorded data or synthetic geometry. The private workbench stays local.

- [Review a drawing](https://lyftium.github.io/vericad.html). Compare two visible labels with the four nuts required by the parts list. The example uses precomputed PDF regions on a single public sheet.
- [Replay an approval request](https://lyftium.github.io/agent.html#approval-cfd). Inspect model output, tool validation and the point where a person must decide.
- [Compare detector exports](https://lyftium.github.io/#vision). Switch between latency, recall and precision for three models tested on the same 512 images.

## Portfolio PDF

The [print source](scripts/portfolio.html) uses the public parts list screenshot. Print it in Chromium at A4 size with backgrounds enabled, no margins or browser headers. Verify that the PDF has one page and the contact and project links are clickable.

## Selected work

- [off-policy-bandit-evaluation](https://github.com/lyftium/off-policy-bandit-evaluation) — On 1,374,327 uniform-random rounds, DM missed the logged BTS CTR. IPW, SNIPW, and DR covered it. Offline estimates only, not A/B lift. SQL on the same logs: random/all CTR 0.0034693344 and bts/all CTR 0.0049532256. Observed log summaries. [Demo](https://github.com/lyftium/off-policy-bandit-evaluation/blob/main/docs/DEMO.md) · [SQL results](https://github.com/lyftium/off-policy-bandit-evaluation/blob/main/sql/RESULTS.md)
- [agent-gateway-stack](https://github.com/lyftium/agent-gateway-stack) — Measured on one Apple M1 Pro against an instant mock: +1.65 ms p50 at concurrency 1. A separate six-task real-model tool eval scored 6/6; that is not a production tool-calling score. The [gateway README](https://github.com/lyftium/agent-gateway-stack#readme) says to open `http://localhost:8000/` to review a run. Vanilla HTML/CSS/JS. Compose uses a keyword mock. Approval records an intent and does not execute a job. SciFact n=300: hybrid_rrf R@1 0.5267 and nDCG@10 0.6561. The 24-passage lexical 1.00 R@1 set is tiny. [README](https://github.com/lyftium/agent-gateway-stack#readme) · [Demo](https://github.com/lyftium/agent-gateway-stack/blob/main/docs/DEMO.md) · [Tool eval](https://github.com/lyftium/agent-gateway-stack/blob/main/results/tool-eval-qwen25-1.5b-q4.json) · [SciFact eval](https://github.com/lyftium/agent-gateway-stack/blob/main/results/scifact-rag-eval.json)
- [lora-finetune-recipe](https://github.com/lyftium/lora-finetune-recipe) — Prompt-matched exact match: three-shot base 0.8 versus adapter 0.96; unprompted 0.0 versus 0.97; schema 0.03 versus 0.04. Synthetic task; adapter weights not published. [Demo](https://github.com/lyftium/lora-finetune-recipe/blob/main/docs/DEMO.md)
- [vllm-serving-benchmark-t4](https://github.com/lyftium/vllm-serving-benchmark-t4) — Original campaign: Qwen2.5-1.5B-Instruct AWQ was 1.61× fp16 at one sequence and 0.50× at 128 (one run per cell). A later Kaggle GPU repeat campaign measured 1.45×–1.52× and 0.50×–0.51×. Those repeats do not replace the original figures. [Demo](https://github.com/lyftium/vllm-serving-benchmark-t4/blob/main/docs/DEMO.md)
- [yolo-onnx-edge-benchmark](https://github.com/lyftium/yolo-onnx-edge-benchmark) — Full-graph INT8 QDQ scored cosine similarity 0.9984 at 640×640 and still dropped to 0/5 detections. Keeping the Detect/DFL head in FP32 recovered 5/5 boxes (IoU 0.971) at 2.46× CPU speedup, and 3.11× at 320². CoreML ran at 232.9 FPS. Single-image calibration. [Results](https://github.com/lyftium/yolo-onnx-edge-benchmark/blob/main/results/edge_benchmark.json)
- [drawing-review-service](https://github.com/lyftium/drawing-review-service) — On 12 synthetic drawings, noisy CPU stubs fail business-defect recall at 0.8333 versus the 0.95 gate. Detection recall 0.9419. Stub-backend harness results, not real-model quality. A held-out re-run scored 12/12 on n=12 synthetic drawings, seed 22. The model retrieved each drawing and called apply_published_rules, which returns the checker rule ids. Evidence was generator region text. That 12/12 is not a vision score or a production agent score. A separate Tesseract 5.3.4 run on the same 12 drawings, with stub localization, measured OCR CER 0.2045 and business-defect recall 0.5. Release gate Fail. Stub localization, not YOLO. [Demo](https://github.com/lyftium/drawing-review-service/blob/main/docs/DEMO.md) · [Evidence](https://github.com/lyftium/drawing-review-service/blob/main/docs/evidence/README.md) · [Held-out eval](https://github.com/lyftium/drawing-review-service/blob/main/results/heldout-agent-eval-qwen25-1.5b-q4.json) · [Tesseract eval](https://github.com/lyftium/drawing-review-service/blob/main/results/eval-tesseract-golden.json)
- [road-damage-yolo-evaluation](https://github.com/lyftium/road-damage-yolo-evaluation) — YOLO11n mAP@50 0.526 and mAP@50-95 0.222 on 402 held-out images. Random 80/20 image split; the same split tunes thresholds, so those results are optimistic. Independent 70/15/15 test: mAP@50 0.512 and mAP@50-95 0.219 on 302 images, thresholds chosen on val only. [Benchmark](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/BENCHMARK.md) · [Independent test](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/results/independent_test_summary.json)

Also: [Kaggle](https://www.kaggle.com/lyftium).

## Reproduce the per-image comparison

The [interactive comparison](https://lyftium.github.io/#per-image) uses matched and unmatched counts from the same images at a fixed threshold. Equal counts do not establish that the models matched the same objects. No image pixels or weights are embedded.

```sh
curl -fsSL https://raw.githubusercontent.com/lyftium/yolo-onnx-edge-benchmark/e5a084e879334b4e4706c2fc495a3d6df410b4c5/results/paired.json -o /tmp/paired.json
python3 scripts/paired.py /tmp/paired.json --svg /tmp/paired-vision.svg
git diff --exit-code -- paired-data.js
```

The generator checks the file digest, rejects calibration images and verifies the object count for each model.

## Hosted browser demos

- `demos/vericad/index.html`: simplified browser demo comparing synthetic drawings, CAD geometry, and specifications, with designer approval.

- `demos/tracking/index.html`: static export from `edge-uav-tracker-rt` commit `b44ffd2`, with a relative sample download and a link back to the portfolio. Two synthetic values that coincided with privacy markers were adjusted slightly: one detection score by 0.001 and one bounding-box coordinate by 0.1.
- `demos/perception/`: static export from `edge-uav-tracker-rt` commit `adb3639`, with 3D sensor fusion, 2D tracking, and flight navigation. The KITTI replay data is licensed under CC BY-NC-SA 3.0; see `demos/perception/KITTI-NOTICE.txt`. Some numeric literals have an added trailing zero because they coincided with privacy markers; their numeric values are unchanged.
- `demos/cad-repair/index.html`: static export from `agent-gateway-stack` commit `977a28ee`, with a link back to the portfolio. The agent is scripted.
- `demos/maintenance-assistant/index.html`: static export from `agent-gateway-stack` commit `a8553d0a`, with a link back to the portfolio. The assistant is scripted.
- `experiments.html`: preserves the previous homepage and its detailed experiments. Old homepage section links redirect there.

Serve the repository with `python3 -m http.server 8000` to preview the site locally.

## Case studies

- [Tracking objects through occlusions](case-tracking.html)
- [Checking parts before approving a design](case-design-review.html)
- [Verifying an agent's changes to a CAD part](case-cad-repair.html)
