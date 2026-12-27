"""Classify crops from the fixed Toronto replay. See FLIGHT.md for scope."""
import argparse
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path

import cv2
from PIL import Image
import torch
from transformers import CLIPModel, CLIPProcessor

ASSETS = Path(__file__).resolve().parents[1] / "assets"
MODEL = "openai/clip-vit-base-patch32"
REVISION = "3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268"
CLASSES = ["fighter jet", "passenger airliner", "helicopter", "propeller airplane", "glider"]
STEP = 15


def samples(data):
    video = ASSETS / "formation.mp4"
    if sha256(video.read_bytes()).hexdigest() != data["video"]:
        raise ValueError("Video and tracking data differ")
    cap = cv2.VideoCapture(str(video))
    try:
        for n, frame in enumerate(data["frames"]):
            ok, image = cap.read()
            if not ok:
                raise ValueError(f"Missing frame {n}")
            if n % STEP:
                continue
            for track, x, y, r, b in frame["t"]:
                yield track, Image.fromarray(cv2.cvtColor(image[y:b, x:r], cv2.COLOR_BGR2RGB))
    finally:
        cap.release()


@torch.inference_mode()
def classify(weights):
    model = CLIPModel.from_pretrained(weights, revision=REVISION, weights_only=True).eval()
    processor = CLIPProcessor.from_pretrained(weights, revision=REVISION, use_fast=False)
    data = json.loads((ASSETS / "formation.json").read_text())
    ids, crops = zip(*samples(data))
    prompts = [f"a photo of a {label} in the sky" for label in CLASSES]
    votes = {}
    for start in range(0, len(ids), 16):
        batch = processor(text=prompts, images=list(crops[start:start+16]),
                          return_tensors="pt", padding=True)
        predictions = model(**batch).logits_per_image.argmax(dim=1).tolist()
        for track, index in zip(ids[start:], predictions):
            votes.setdefault(track, []).append(CLASSES[index])
    for track, labels in votes.items():
        print(track, Counter(labels))
    result = dict(video=data["video"], model=MODEL, revision=REVISION,
                  classes=CLASSES, step=STEP, votes=votes)
    (ASSETS / "airshow-types.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--weights", default=MODEL, help="Optional local copy of the pinned snapshot")
    classify(parser.parse_args().weights)
