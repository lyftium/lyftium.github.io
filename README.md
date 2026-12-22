# lyftium.github.io

Public hiring notes for `lyftium` — data scientist and AI engineer · Paris · FR/EN · open to CDI.

**Live:** [lyftium.github.io](https://lyftium.github.io/) · [profile notes](https://github.com/lyftium/lyftium#readme)

The site is a short research-style page: abstract, numbered sections, tables, and repository links. Figures below are copied from the named repositories with their limits.

## Findings kept on the site

- [drawing-review-service](https://github.com/lyftium/drawing-review-service) — Noisy stubs fail business-defect recall 0.8333 vs 0.95 on 12 synthetic drawings. [Demo](https://github.com/lyftium/drawing-review-service/blob/main/docs/DEMO.md)
- [road-damage-yolo-evaluation](https://github.com/lyftium/road-damage-yolo-evaluation) — YOLO11n mAP@50 0.526 on 402 held-out images; random image split, and the same split tunes thresholds. Independent 70/15/15 test: mAP@50 0.512 and mAP@50-95 0.219 on 302 images. [Independent test](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/results/independent_test_summary.json)
- [off-policy-bandit-evaluation](https://github.com/lyftium/off-policy-bandit-evaluation) — On 1,374,327 uniform-random rounds, DM missed the logged BTS CTR; IPW, SNIPW, and DR covered it. [Demo](https://github.com/lyftium/off-policy-bandit-evaluation/blob/main/docs/DEMO.md)
- [agent-gateway-stack](https://github.com/lyftium/agent-gateway-stack) — Six-task tool eval 6/6; mock overhead +1.65 ms p50. [Demo](https://github.com/lyftium/agent-gateway-stack/blob/main/docs/DEMO.md)
- [lora-finetune-recipe](https://github.com/lyftium/lora-finetune-recipe) — Prompt-matched three-shot exact match: base 0.8 vs adapter 0.96. [Demo](https://github.com/lyftium/lora-finetune-recipe/blob/main/docs/DEMO.md)
- [vllm-serving-benchmark-t4](https://github.com/lyftium/vllm-serving-benchmark-t4) — Original 1.61× / 0.50×; later Kaggle repeats 1.45×–1.52× / 0.50×–0.51×. [Demo](https://github.com/lyftium/vllm-serving-benchmark-t4/blob/main/docs/DEMO.md)
- [yolo-onnx-edge-benchmark](https://github.com/lyftium/yolo-onnx-edge-benchmark) — Mixed INT8 QDQ recovered 5/5 boxes after full QDQ collapsed to 0/5.

## CAD

- [VERICAD](https://github.com/lyftium/VERICAD) — [note](https://lyftium.github.io/vericad.html). Real-PDF mAP@50 ≈ 0.80 on n=14, below 0.82. LLaVA F1 0.5827.

Also: [Kaggle](https://www.kaggle.com/lyftium).
