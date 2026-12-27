"""Regenerate the portfolio's 2D airshow replay. See FLIGHT.md for dependencies."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import cv2
from edge_uav_tracker import Detection, MultiObjectTracker, TrackerConfig
from ultralytics import YOLO

ASSETS = Path(__file__).resolve().parents[1] / "assets"
VIDEO = ASSETS / "formation.mp4"


def detect(weights: Path):
    capture = cv2.VideoCapture(str(VIDEO))
    if not capture.isOpened():
        raise RuntimeError(f"Cannot read {VIDEO}")
    model = YOLO(str(weights))
    try:
        while True:
            ok, image = capture.read()
            if not ok:
                break
            result = model.predict(image, classes=[4], imgsz=960, conf=0.18,
                                   iou=0.5, device="cpu", verbose=False)[0]
            yield [[round(value, 2) for value in row[:5]]
                   for row in result.boxes.data.tolist()]
    finally:
        capture.release()


def replay(predictions):
    tracker = MultiObjectTracker(TrackerConfig(use_reid=False, min_hits=1))
    frames = []
    for rows in predictions:
        detections = [Detection(tuple(row[:4]), row[4]) for row in rows]
        tracks = tracker.step(detections)
        frames.append({
            "d": [[*map(round, det.bbox), round(det.score * 100)] for det in detections],
            "t": [[key, *map(round, box)] for key, box in tracks.items()],
        })
    if len(frames) != 300:
        raise ValueError(f"Expected 300 frames, got {len(frames)}")
    return {"fps": 30, "width": 1152, "height": 648,
            "video": sha256(VIDEO.read_bytes()).hexdigest(), "frames": frames}


def publish(data):
    (ASSETS / "formation.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weights", type=Path)
    publish(replay(detect(parser.parse_args().weights)))
