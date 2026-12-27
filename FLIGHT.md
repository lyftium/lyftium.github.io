# Four aircraft, one camera

[Watch the replay](https://lyftium.github.io/#flight) · [Frame data](assets/formation.json) · [Tracker code](https://github.com/lyftium/edge-uav-tracker-rt/tree/c02f822d2ff1955ae18f908f1ac6b5c4300a44cb)

The camera pans with four aircraft in close formation. Select **Video** to inspect the source, **YOLO11n** to see detections with rounded model scores, or **Tracks** to see the identities carried forward by the tracker. Pause and scrub the timeline to compare the same frame. The trails show image coordinates over up to 45 frames. Camera motion contributes to those paths.

## Reading an aircraft

Select a track number or click an aircraft. The percentage on a selected box is the score of the overlapping YOLO11n airplane detection. The CLIP vote count under the film summarizes the whole track. The aircraft model in the header is an editorial annotation from the [Blue Angels fleet history](https://www.blueangels.navy.mil/history/) and the [Toronto show dates](https://www.dvidshub.net/news/printable/410628). The team transitioned to the F/A-18 Super Hornet in 2021.

I sampled every fifteenth frame starting with frame zero. For each track I compared the cropped box to five fixed text prompts using [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32). It ranked fighter jet first on 20, 17, 16 and 17 of 20 crops. All ten remaining votes went to propeller airplane. Similar images, paint schemes, adjacent aircraft in a crop and the choice of prompts can bias this result. This is a single formation of one aircraft type. The counts show agreement across crops, not classification accuracy on unseen aircraft. [Inspect the votes](assets/airshow-types.json).

The plot covers ten seconds. Each point is the distance between box centres six frames before and six frames after the selected frame, divided by the elapsed seconds (endpoints use a shorter window clipped to the recording). By default the HUD converts apparent image speed to **estimated knots (`kt`)** and vertical offset relative to the formation centroid to **estimated feet (`ΔY`, `ft`)** using a `16.0 m` oblique F/A-18E/F span reference (`13.62 m` wingspan / `18.31 m` length, `1 m/s = 1.943844 kt`, `1 m = 3.28084 ft`). Use the inline **`kt` / `px/s` toggle** to inspect raw source pixels per second at `1152 × 648`. The short arrows show movement over three frames with length clipped for legibility. The camera pans with the jets and there is no IMU, barometer or visible horizon, so these monocular readouts show camera-frame apparent motion and relative formation vertical separation — **not** true airspeed, MSL altitude or heading.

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
python -m pip install transformers==4.57.6 pillow==13.0.0
python scripts/airshow_types.py
```

The recorded OpenCV runtime reported 5.1.0 (headless build 5.1.0.95). The source for inference is the committed 1152 × 648 MP4. Decoder and dependency versions can change numerical outputs. Each frame contains detector rows `d = [left, top, right, bottom, score_percent]` and tracker rows `t = [id, left, top, right, bottom]` in pixels. Use a local HTTP server to preview the static site.

## Recording credit

[Blue Angels in close formation](https://commons.wikimedia.org/wiki/File:USAF_Blue_Angels_in_close_formation.webm) by Lucastphotography, Toronto International Air Show, 3 September 2023. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, transcoded to silent MP4 and WebM, with optional color treatment and tracking graphics rendered in the browser. The camera footage is independent of the tracker project.

## Paired flight data

[Replay the archive](https://lyftium.github.io/#telemetry) · [301 time samples per aircraft](assets/flight-pair.json) · [Extraction code](scripts/flight_pair.py)

This is a second recording from a civilian film shoot in France on 1 December 2017. The Boeing 787 and the Socata TBM 900 follow similar paths before separating. Select the slider and press the arrow keys to move by one second. The display starts at 15:22 UTC so both paths are visible. Playback loops over the five minutes from 15:19 through 15:24 UTC at 15× by default. The faint dashed lines show later recorded positions.

The two rows give ground speed in knots, reported altitude in feet and ground track in degrees. The archive is sampled at one-second intervals and may already contain resampled observations. The display keeps those timestamps and rounds each quantity to the nearest whole unit. The diagram uses a local projection with exaggerated height above a 9,000 ft drawing plane. It cannot be used to judge physical separation. No values from these records describe the four aircraft filmed in Toronto.

Adapted from Xavier Olive’s [traffic sample](https://github.com/xoolive/traffic/blob/1d34bad4ec54cd27b75952d67302f918a836acbd/src/traffic/data/samples/featured/dreamliner_airfrance.json.gz), [scenario description](https://github.com/xoolive/traffic/blob/1d34bad4ec54cd27b75952d67302f918a836acbd/docs/data_sources/samples.rst) and [field definitions](https://traffic-viz.github.io/api_reference/traffic.core.flight.html). [MIT licence](assets/traffic-license.txt). To reproduce the excerpt, download the pinned sample and run `python scripts/flight_pair.py dreamliner_airfrance.json.gz` from the repository root.
