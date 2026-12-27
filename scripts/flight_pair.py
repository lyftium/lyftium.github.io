"""Extract a five-minute excerpt from the pinned traffic sample. See FLIGHT.md."""
from datetime import datetime, timezone
import gzip
import json
import math
from pathlib import Path
import sys

START = int(datetime(2017, 12, 1, 15, 19, tzinfo=timezone.utc).timestamp())
FIELDS = ("latitude", "longitude", "groundspeed", "altitude", "track")
TRACES = ("AFR787V", "FWKDL")
OUT = Path(__file__).resolve().parents[1] / "assets/flight-pair.json"


def extract(filename):
    with gzip.open(filename) as archive:
        source = json.load(archive)
    tracks = []
    for call in TRACES:
        rows = {r["timestamp"]: r for r in source if r["callsign"] == call}
        track = []
        for t in range(START, START + 301):
            record = rows[t * 1000]
            values = [record[field] for field in FIELDS]
            if not all(math.isfinite(v) for v in values):
                raise ValueError(f"Missing observation at {t}")
            track.append([round(v, 5) if i < 2 else int(round(v)) for i, v in enumerate(values)])
        tracks.append(track)
    return dict(utc=START, fields=FIELDS, tracks=tracks)


if __name__ == "__main__":
    OUT.write_text(json.dumps(extract(sys.argv[1]), separators=(",", ":")) + "\n")
