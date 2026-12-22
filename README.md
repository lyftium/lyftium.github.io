# lyftium.github.io

Hiring portfolio for `lyftium` — Data scientist & AI engineer · Paris · FR/EN · open to CDI.

**Live:** [lyftium.github.io](https://lyftium.github.io/) · [profile paper](https://github.com/lyftium/lyftium#readme)

## Featured findings

- [road-damage-yolo-evaluation](https://github.com/lyftium/road-damage-yolo-evaluation) — YOLO11n mAP@50 0.526 on 402 held-out images; random image split, and the same split tunes thresholds, so those results are optimistic. Independent 70/15/15 test: mAP@50 0.512 and mAP@50-95 0.219 on 302 images, thresholds frozen from validation. [Benchmark](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/BENCHMARK.md) · [Independent test](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/results/independent_test_summary.json)
- [off-policy-bandit-evaluation](https://github.com/lyftium/off-policy-bandit-evaluation) — On 1,374,327 uniform-random rounds, DM missed the logged BTS CTR; IPW, SNIPW, and DR covered it. Offline estimates, not A/B lift. [Demo](https://github.com/lyftium/off-policy-bandit-evaluation/blob/main/docs/DEMO.md)
- [agent-gateway-stack](https://github.com/lyftium/agent-gateway-stack) — At concurrency 1 the gateway added 1.65 ms p50 over an instant mock. A separate six-task real-model tool eval scored 6/6; that set is small and is not a production tool-calling score. [Demo](https://github.com/lyftium/agent-gateway-stack/blob/main/docs/DEMO.md) · [Tool eval](https://github.com/lyftium/agent-gateway-stack/blob/main/results/tool-eval-qwen25-1.5b-q4.json)
- [lora-finetune-recipe](https://github.com/lyftium/lora-finetune-recipe) — Prompt-matched exact match: three-shot base 0.8 vs adapter 0.96; unprompted 0.0 vs 0.97; schema 0.03 vs 0.04. Synthetic; adapter weights not published. [Demo](https://github.com/lyftium/lora-finetune-recipe/blob/main/docs/DEMO.md)
- [vllm-serving-benchmark-t4](https://github.com/lyftium/vllm-serving-benchmark-t4) — Original campaign: Qwen2.5-1.5B-Instruct AWQ was 1.61× fp16 at one sequence and 0.50× at 128 (one run per cell). A later Kaggle GPU repeat campaign measured 1.45×–1.52× and 0.50×–0.51×; those repeats do not replace the original figures. [Demo](https://github.com/lyftium/vllm-serving-benchmark-t4/blob/main/docs/DEMO.md)
- [drawing-review-service](https://github.com/lyftium/drawing-review-service) — Noisy stubs failed business-defect recall 0.8333 vs 0.95 on 12 synthetic drawings. [Demo](https://github.com/lyftium/drawing-review-service/blob/main/docs/DEMO.md)
- [yolo-onnx-edge-benchmark](https://github.com/lyftium/yolo-onnx-edge-benchmark)

## CAD / VERICAD catalogue

- [VERICAD](https://github.com/lyftium/VERICAD) — 2D/3D CAD walkthrough. [Showcase](https://lyftium.github.io/vericad.html)

Also: [Kaggle](https://www.kaggle.com/lyftium).
