# Four aircraft, one camera

[Watch the replay](https://lyftium.github.io/#flight) · [Frame data](assets/formation.json) · [Tracker code](https://github.com/lyftium/edge-uav-tracker-rt/tree/c02f822d2ff1955ae18f908f1ac6b5c4300a44cb)

The camera pans with four aircraft in close formation. Select **Video** to inspect the source, **YOLO11n** to see detections with rounded model scores, or **Tracks** to see the identities carried forward by the tracker. Pause and scrub the timeline to compare the same frame. The trails show image coordinates over up to 45 frames. Camera motion contributes to those paths.

## Evidence and scope

- A single 10-second recording at 30 frames per second, with 300 frames and 1,200 aircraft detections. Four track IDs persist in the output from the first frame to the last.
- The detector used the COCO airplane class with a confidence threshold of 0.18, an IoU threshold of 0.5 and input size 960. The motion tracker uses Kalman prediction and Hungarian assignment with overlap and Mahalanobis distance. It starts on the first qualifying observation. Appearance features are disabled.
- Inference ran offline on the decoded MP4. The browser synchronizes the saved results to the video clock. Playback rate says nothing about model throughput on embedded hardware.
- This shot has good visibility and little occlusion. Persistent IDs alone cannot prove correct association. It has no independent identity annotations, so I report no accuracy score for this clip. See the [separate controlled study](https://lyftium.github.io/case-tracking.html) for identity evaluation under occlusion and an independent 3D replay.

## Reproduction

From this repository root in a Python 3.11 virtual environment, use a local copy of the Ultralytics YOLO11n detection weights. Recorded checkpoint SHA-256 is `0ebbc80d4a7680d14987a577cd21342b65ecfd94632bd9a8da63ae6417644ee1`.

```sh
python -m pip install ultralytics==8.4.188 torch==2.14.1 opencv-python==5.0.0.93
python -m pip install git+https://github.com/lyftium/edge-uav-tracker-rt.git@c02f822d2ff1955ae18f908f1ac6b5c4300a44cb
python scripts/formation_replay.py /path/to/yolo11n.pt
```

The recorded OpenCV runtime reported 5.1.0 (headless build 5.1.0.95). The source for inference is the committed 1152 × 648 MP4. Decoder and dependency versions can change numerical outputs. Each frame contains detector rows `d = [left, top, right, bottom, score_percent]` and tracker rows `t = [id, left, top, right, bottom]` in pixels. Use a local HTTP server to preview the static site.

## Recording credit

[Blue Angels in close formation](https://commons.wikimedia.org/wiki/File:USAF_Blue_Angels_in_close_formation.webm) by Lucastphotography, Toronto International Air Show, 3 September 2023. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, transcoded to silent MP4 and WebM, with optional color treatment and tracking graphics rendered in the browser. The camera footage is independent of the tracker project.
