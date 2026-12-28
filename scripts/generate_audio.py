"""
Generate synced ElevenLabs voiceover + tactile drafting studio sound effects
for the 38-second 3D Sketch Grid Explainer video, mix into explainer-audio.mp3,
and mux directly into sketch-grid-explainer.mp4.

Loads ELEVENLABS_API_KEY from .env before initializing the ElevenLabs SDK.
"""
import os
import pathlib
import subprocess
import sys

from dotenv import load_dotenv

PROJECT_DIR = pathlib.Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_DIR / ".env")

from elevenlabs import ElevenLabs  # noqa: E402

VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"  # George (pre-made narrative voice)
TTS_MODEL = "eleven_v4"
SFX_MODEL = "eleven_text_to_sound_v3"
TOTAL_DURATION = 38.0

# 6 narration segments aligned strictly to the 6 3D animation chapters
CHAPTER_LINES = [
    {
        "id": "ch01",
        "start": 0.25,
        "max_dur": 5.0,
        "text": "Print at one hundred percent scale, and check the ten centimeter bar with your ruler.",
    },
    {
        "id": "ch02",
        "start": 5.75,
        "max_dur": 5.0,
        "text": "Cut out Strip A—five exact squares—along with your margin gauges.",
    },
    {
        "id": "ch03",
        "start": 11.25,
        "max_dur": 6.4,
        "text": "Align each gauge flush to the sheet edges, mark the margins, and draw the outer frame.",
    },
    {
        "id": "ch04",
        "start": 18.25,
        "max_dur": 7.4,
        "text": "Set zero on the left border, tick five squares across, and repeat three times on top and bottom.",
    },
    {
        "id": "ch05",
        "start": 26.25,
        "max_dur": 5.5,
        "text": "Rotate Strip A ninety degrees, slide twice down the left, and copy to the right.",
    },
    {
        "id": "ch06",
        "start": 32.25,
        "max_dur": 5.5,
        "text": "Connect every tick for one hundred fifty squares, and verify the ninety-seven point three five centimeter diagonal.",
    },
]

# Tactile studio sound effects placed at exact animation moments
SFX_CUES = [
    {
        "id": "sfx_ruler_slide",
        "prompt": "Clean subtle brushed metal ruler sliding gently onto thick drawing paper on a quiet desk",
        "duration": 1.6,
        "influence": 0.65,
        "placements": [(1.0, 0.28)],
    },
    {
        "id": "sfx_paper_lift",
        "prompt": "Crisp clean paper cutout lifting smoothly off a desk in a quiet studio, soft tactile whoosh",
        "duration": 1.8,
        "influence": 0.65,
        "placements": [(6.7, 0.30), (20.6, 0.18), (26.0, 0.24)],
    },
    {
        "id": "sfx_pencil_stroke",
        "prompt": "Soft precise graphite drafting pencil drawing crisp short tick marks on heavy paper",
        "duration": 2.0,
        "influence": 0.70,
        "placements": [(12.1, 0.26), (15.5, 0.24), (19.0, 0.22), (27.3, 0.22), (32.4, 0.24)],
    },
    {
        "id": "sfx_verify_chime",
        "prompt": "Warm minimal subtle soft architectural confirmation bell chime, gentle and clean",
        "duration": 1.4,
        "influence": 0.75,
        "placements": [(3.7, 0.24), (36.1, 0.30)],
    },
]


def probe_duration(path: pathlib.Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def write_stream(audio_iter, out_path: pathlib.Path) -> None:
    with open(out_path, "wb") as f:
        for chunk in audio_iter:
            if chunk:
                f.write(chunk)


def generate_assets(cache_dir: pathlib.Path) -> None:
    if not os.environ.get("ELEVENLABS_API_KEY"):
        raise RuntimeError("ELEVENLABS_API_KEY is not set. Check your .env file.")

    client = ElevenLabs()
    cache_dir.mkdir(parents=True, exist_ok=True)

    # 1. Generate narration chapters with request stitching for consistent tone
    for idx, ch in enumerate(CHAPTER_LINES):
        out_path = cache_dir / f"{ch['id']}.mp3"
        if out_path.exists() and out_path.stat().st_size > 1000:
            print(f"[cached] {out_path.name}")
            continue

        kwargs = {
            "text": ch["text"],
            "voice_id": VOICE_ID,
            "model_id": TTS_MODEL,
            "output_format": "mp3_44100_128",
        }
        if idx > 0:
            kwargs["previous_text"] = CHAPTER_LINES[idx - 1]["text"]
        if idx < len(CHAPTER_LINES) - 1:
            kwargs["next_text"] = CHAPTER_LINES[idx + 1]["text"]

        print(f"[tts] Generating {ch['id']}...")
        audio = client.text_to_speech.convert(**kwargs)
        write_stream(audio, out_path)
        print(f"      -> {out_path.name} ({probe_duration(out_path):.2f}s)")

    # 2. Generate studio foley SFX using SFX v3
    for sfx in SFX_CUES:
        out_path = cache_dir / f"{sfx['id']}.mp3"
        if out_path.exists() and out_path.stat().st_size > 1000:
            print(f"[cached] {out_path.name}")
            continue

        print(f"[sfx] Generating {sfx['id']}...")
        audio = client.text_to_sound_effects.convert(
            text=sfx["prompt"],
            model_id=SFX_MODEL,
            duration_seconds=sfx["duration"],
            prompt_influence=sfx["influence"],
            output_format="mp3_44100_128",
        )
        write_stream(audio, out_path)
        print(f"      -> {out_path.name} ({probe_duration(out_path):.2f}s)")


def mix_and_mux(cache_dir: pathlib.Path) -> None:
    audio_out = PROJECT_DIR / "explainer-audio.mp3"
    video_in = PROJECT_DIR / "sketch-grid-explainer.mp4"
    video_tmp = PROJECT_DIR / "sketch-grid-explainer.muxed.mp4"

    inputs = ["-f", "lavfi", "-t", str(TOTAL_DURATION), "-i", "anullsrc=r=44100:cl=stereo"]
    filter_parts = []
    mix_labels = ["[0:a]"]
    inp_idx = 1

    # Place narration chapters cleanly within their exact windows
    for ch in CHAPTER_LINES:
        p = cache_dir / f"{ch['id']}.mp3"
        dur = probe_duration(p)
        tempo_filter = ""
        if dur > ch["max_dur"]:
            rate = min(1.22, dur / ch["max_dur"])
            tempo_filter = f"atempo={rate:.4f},"
            print(f"      [fit] {ch['id']} {dur:.2f}s -> {dur/rate:.2f}s (atempo {rate:.3f})")

        delay_ms = int(round(ch["start"] * 1000))
        lbl = f"[v{inp_idx}]"
        inputs.extend(["-i", str(p)])
        filter_parts.append(
            f"[{inp_idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,"
            f"{tempo_filter}volume=1.0,adelay={delay_ms}|{delay_ms}{lbl}"
        )
        mix_labels.append(lbl)
        inp_idx += 1

    # Place tactile studio SFX cues
    for sfx in SFX_CUES:
        p = cache_dir / f"{sfx['id']}.mp3"
        for start_s, vol in sfx["placements"]:
            delay_ms = int(round(start_s * 1000))
            lbl = f"[s{inp_idx}]"
            inputs.extend(["-i", str(p)])
            filter_parts.append(
                f"[{inp_idx}:a]aformat=sample_rates=44100:channel_layouts=stereo,"
                f"volume={vol:.2f},adelay={delay_ms}|{delay_ms}{lbl}"
            )
            mix_labels.append(lbl)
            inp_idx += 1

    filter_complex = (
        ";".join(filter_parts)
        + f";{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:normalize=0,"
        + f"alimiter=limit=0.92,atrim=0:{TOTAL_DURATION},afade=t=out:st={TOTAL_DURATION - 0.6:.2f}:d=0.6[aout]"
    )

    print("[mix] Building master stereo soundtrack -> explainer-audio.mp3")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            *inputs,
            "-filter_complex",
            filter_complex,
            "-map",
            "[aout]",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "160k",
            str(audio_out),
        ],
        check=True,
    )

    if video_in.exists():
        print("[mux] Muxing soundtrack into sketch-grid-explainer.mp4")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(video_in),
                "-i",
                str(audio_out),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "160k",
                "-shortest",
                "-movflags",
                "+faststart",
                str(video_tmp),
            ],
            check=True,
        )
        video_tmp.replace(video_in)
        print(f"DONE! Updated {video_in.name} ({video_in.stat().st_size / (1024*1024):.2f} MB) + {audio_out.name}")


if __name__ == "__main__":
    cache = pathlib.Path(os.environ.get("TEMP", "/tmp")) / "sketch-grid-elevenlabs-cache"
    generate_assets(cache)
    mix_and_mux(cache)
