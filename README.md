# lyftium.github.io

Portfolio for `lyftium` — Data scientist & AI engineer · Paris · FR/EN · open to CDI.

**Live:** [lyftium.github.io](https://lyftium.github.io/) · [profile README](https://github.com/lyftium/lyftium#readme)

## Selected work

- [drawing-review-service](https://github.com/lyftium/drawing-review-service) — On 12 synthetic drawings, noisy CPU stubs fail business-defect recall at 0.8333 versus the 0.95 gate. Detection recall 0.9419. Stub-backend harness results, not real-model quality. A held-out re-run scored 12/12 on n=12 synthetic drawings, seed 22. The model retrieved each drawing and called apply_published_rules, which returns the checker rule ids. Evidence was generator region text. That 12/12 is not a vision score or a production agent score. [Demo](https://github.com/lyftium/drawing-review-service/blob/main/docs/DEMO.md) · [Evidence](https://github.com/lyftium/drawing-review-service/blob/main/docs/evidence/README.md) · [Held-out eval](https://github.com/lyftium/drawing-review-service/blob/main/results/heldout-agent-eval-qwen25-1.5b-q4.json)
- [road-damage-yolo-evaluation](https://github.com/lyftium/road-damage-yolo-evaluation) — YOLO11n mAP@50 0.526 and mAP@50-95 0.222 on 402 held-out images. Random 80/20 image split; the same split tunes thresholds, so those results are optimistic. Independent 70/15/15 test: mAP@50 0.512 and mAP@50-95 0.219 on 302 images, thresholds chosen on val only. [Benchmark](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/BENCHMARK.md) · [Independent test](https://github.com/lyftium/road-damage-yolo-evaluation/blob/main/results/independent_test_summary.json)
- [off-policy-bandit-evaluation](https://github.com/lyftium/off-policy-bandit-evaluation) — On 1,374,327 uniform-random rounds, DM missed the logged BTS CTR. IPW, SNIPW, and DR covered it. Offline estimates only, not A/B lift. [Demo](https://github.com/lyftium/off-policy-bandit-evaluation/blob/main/docs/DEMO.md)
- [agent-gateway-stack](https://github.com/lyftium/agent-gateway-stack) — Measured on one Apple M1 Pro against an instant mock: +1.65 ms p50 at concurrency 1. A separate six-task real-model tool eval scored 6/6; that is not a production tool-calling score. [Demo](https://github.com/lyftium/agent-gateway-stack/blob/main/docs/DEMO.md) · [Tool eval](https://github.com/lyftium/agent-gateway-stack/blob/main/results/tool-eval-qwen25-1.5b-q4.json)
- [lora-finetune-recipe](https://github.com/lyftium/lora-finetune-recipe) — Prompt-matched exact match: three-shot base 0.8 versus adapter 0.96; unprompted 0.0 versus 0.97; schema 0.03 versus 0.04. Synthetic task; adapter weights not published. [Demo](https://github.com/lyftium/lora-finetune-recipe/blob/main/docs/DEMO.md)
- [vllm-serving-benchmark-t4](https://github.com/lyftium/vllm-serving-benchmark-t4) — Original campaign: Qwen2.5-1.5B-Instruct AWQ was 1.61× fp16 at one sequence and 0.50× at 128 (one run per cell). A later Kaggle GPU repeat campaign measured 1.45×–1.52× and 0.50×–0.51×. Those repeats do not replace the original figures. [Demo](https://github.com/lyftium/vllm-serving-benchmark-t4/blob/main/docs/DEMO.md)
- [yolo-onnx-edge-benchmark](https://github.com/lyftium/yolo-onnx-edge-benchmark)

## CAD

- [VERICAD](https://github.com/lyftium/VERICAD) — YOLO v27 real-PDF mAP@50 ≈ 0.80 (n=14), held below the 0.82 gate. LLaVA v6 F1=0.5827 (n=181, below 0.70). [Walkthrough](https://lyftium.github.io/vericad.html)

Also: [Kaggle](https://www.kaggle.com/lyftium).
