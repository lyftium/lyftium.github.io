# lyftium.github.io

I’m an aerospace engineer with CATIA V5 design experience. I build tools for engineers to review drawings, test CAD agents and track objects in video.

[Website](https://lyftium.github.io/) · [En français](https://lyftium.github.io/fr.html) · [One-page PDF](lyftium.pdf) · [GitHub profile](https://github.com/lyftium) · [contact@lyftium.com](mailto:contact@lyftium.com)

## About me

I’m an aerospace engineer and data scientist looking for a permanent position in applied AI or computer vision. I work in French and English and am flexible on location.

- [VERICAD](https://lyftium.github.io/vericad.html) shows why two labels for four nuts can be correct on an assembly drawing.
- [CAD evaluation](https://lyftium.github.io/case-cad-repair.html#evaluation) shows how six impossible tasks break a tie between two repair methods.
- [The agent replay](https://lyftium.github.io/agent.html) shows six recorded requests, including one that requires approval.
- [Inspect a classification error](https://lyftium.github.io/#flight) by selecting **Errors** in the Toronto air show replay.
- [Compare two recorded flights](https://lyftium.github.io/#telemetry) in ground-speed knots and feet. This French flight record is separate from the air show. [Data and methods](FLIGHT.md).
- [Try the frame budget](https://lyftium.github.io/experiments.html#frame-budget) to see the latency and missed detections behind the model choice.

## Site structure

[English](index.html) and [French](fr.html) lead with [VERICAD](vericad.html) and four engineering studies. [Projects](projects.html) keeps the interactive demos and case studies. [Experiments](experiments.html) contains the measured comparisons and links to [results and limits](RESULTS.md).

The [React retriever comparison](agent.html#retrievers) uses a local snapshot of the [SciFact test results](https://github.com/lyftium/agent-gateway-stack/blob/main/results/scifact-rag-eval.json). Rebuild the static bundle with `cd ui && npm ci && npm run build`. No API credentials are required. React and React DOM are distributed under [MIT](ui/LICENSE-react.txt).

Airport photograph by Richard Bartz (Makro Freak), [source and author](https://commons.wikimedia.org/wiki/File:Munich_Airport_plane_handling_at_sunset.jpg), [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/). The overlay and crop use the same license. The [flight replay](FLIGHT.md) uses a Toronto air show recording by Lucastphotography ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), resized and transcoded with optional tracking overlays. Geist is bundled under its [font license](assets/geist-license.txt).

## Selected demonstrations

Start with [item 13](vericad.html), [open the workbench screenshots](vericad.html#interface) or [edit a drawing](demos/vericad/index.html). The public examples use recorded data or synthetic geometry. The private workbench stays local.

- [Review a drawing](https://lyftium.github.io/vericad.html). Compare two visible labels with the four nuts required by the parts list. The example uses precomputed PDF regions on a single public sheet.
- [Replay an approval request](https://lyftium.github.io/agent.html#approval-cfd). Inspect model output, tool validation and the point where a person must decide.
- [Compare detector exports](https://lyftium.github.io/#vision). Switch between latency, recall and precision for three models tested on the same 512 images.

## One-page PDF

The [print source](scripts/portfolio.html) uses the public parts list screenshot. Print it in Chromium at A4 size with backgrounds enabled, no margins or browser headers. Verify that the PDF has one page and the contact and project links are clickable.

## Selected work

- [VERICAD](https://github.com/lyftium/VERICAD) · Drawing review and dataset preparation.
- [CAD agent evaluation](https://github.com/lyftium/agentic-cad-verifier) · Repair and abstention on 30 synthetic STEP tasks.
- [Agent gateway](https://github.com/lyftium/agent-gateway-stack) · Input validation, approval and retrieval evaluation.
- [Tracking](https://github.com/lyftium/edge-uav-tracker-rt) · C++17 and Rust implementations and visual odometry tests.
- [vLLM serving](https://github.com/lyftium/vllm-serving-benchmark-t4) · Repeated throughput comparisons on Tesla T4 GPUs.
- [LoRA fine-tuning](https://github.com/lyftium/lora-finetune-recipe) · Prompt-matched evaluation on 100 synthetic cases.

[Kaggle](https://www.kaggle.com/lyftium).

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

- `demos/tracking/index.html`: static export from `edge-uav-tracker-rt` commit `b44ffd2`, with a relative sample download and a link back to the site. Two synthetic values that coincided with privacy markers were adjusted slightly: one detection score by 0.001 and one bounding-box coordinate by 0.1.
- `demos/perception/`: static export from `edge-uav-tracker-rt` commit `adb3639`, with 3D sensor fusion, 2D tracking, and flight navigation. The KITTI replay data is licensed under CC BY-NC-SA 3.0; see `demos/perception/KITTI-NOTICE.txt`. Some numeric literals have an added trailing zero because they coincided with privacy markers; their numeric values are unchanged.
- `demos/cad-repair/index.html`: static export from `agent-gateway-stack` commit `977a28ee`, with a link back to the site. The agent is scripted.
- `demos/maintenance-assistant/index.html`: static export from `agent-gateway-stack` commit `a8553d0a`, with a link back to the site. The assistant is scripted.
- `experiments.html`: preserves the previous homepage and its detailed experiments. Old homepage section links redirect there.

Serve the repository with `python3 -m http.server 8000` to preview the site locally.

## Case studies

- [Tracking objects through occlusions](case-tracking.html)
- [Checking parts before approving a design](case-design-review.html)
- [Verifying an agent's changes to a CAD part](case-cad-repair.html)
