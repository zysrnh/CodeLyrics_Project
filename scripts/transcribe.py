"""
Optional helper script to auto-transcribe an audio/video file into word-level lyrics.json
using faster-whisper (best run on Google Colab or locally with `pip install faster-whisper`).

Usage:
    python scripts/transcribe.py song.mp3 lyrics.json
"""

import json
import sys


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/transcribe.py <audio_file> [output.json]")
        sys.exit(1)

    audio_path = sys.argv[1]
    out_path = sys.argv[2] if len(sys.argv) >= 3 else "lyrics.json"

    from faster_whisper import WhisperModel

    model = WhisperModel("small", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_path, word_timestamps=True)

    lyrics = []
    for seg in segments:
        words = [
            {
                "w": w.word.lstrip() + " ",
                "t": round(float(w.start), 2),
                "end": round(float(w.end), 2),
            }
            for w in (seg.words or [])
        ]
        if words:
            words[-1]["w"] = words[-1]["w"].rstrip()
        lyrics.append({
            "t": round(float(seg.start), 2),
            "end": round(float(seg.end), 2),
            "text": seg.text.strip(),
            "code": seg.text.strip(),
            "words": words,
        })

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(lyrics, f, indent=2, ensure_ascii=False)

    print(f"Saved {len(lyrics)} lines to {out_path}")


if __name__ == "__main__":
    main()
