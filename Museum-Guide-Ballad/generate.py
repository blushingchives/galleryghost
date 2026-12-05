"""Generate the museum narration and answers specified in the adjacent project plan."""

from array import array
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from getpass import GetPassWarning, getpass
import json
import math
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import warnings
import wave
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
RATE = 24000


def read_plan():
    plan = (ROOT.parent / "plan.md").read_text(encoding="utf-8-sig")
    voice = re.search(r"^> (Use a chill surfer vibe\..+)$", plan, re.M)
    clips = re.findall(r"^\| `([a-z0-9_-]+\.wav)` \| (.+?) \|$", plan, re.M)
    if voice is None or len(clips) != 15 or len(dict(clips)) != 15:
        raise ValueError("Expected voice instructions and 15 distinct filenames in plan.md.")
    return voice[1], clips


def retry_delay(header, attempt):
    if header:
        try:
            return max(0, float(header))
        except ValueError:
            try:
                return max(0, (parsedate_to_datetime(header) - datetime.now(timezone.utc)).total_seconds())
            except (TypeError, ValueError):
                pass
    return 2 ** attempt


def synthesize(key, text, instructions):
    request = Request(
        "https://api.openai.com/v1/audio/speech",
        data=json.dumps(dict(model="gpt-4o-mini-tts", voice="ballad",
                             response_format="pcm", input=text, instructions=instructions)).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        method="POST",
    )
    for attempt in range(4):
        try:
            with urlopen(request, timeout=90) as response:
                payload = response.read()
                if response.status != 200 or not payload or len(payload) % 2:
                    raise ValueError("Speech API returned an invalid PCM payload.")
                return payload
        except HTTPError as error:
            try:
                detail = json.loads(error.read()).get("error", {})
            except (ValueError, AttributeError):
                detail = {}
            code = detail.get("code")
            message = str(detail.get("message") or error.reason).replace(key, "[redacted]")
            temporary = error.code == 429 or 500 <= error.code <= 599
            delay = retry_delay(error.headers.get("Retry-After"), attempt)
            if not temporary or code in {"insufficient_quota", "billing_hard_limit_reached"} or attempt == 3 or delay > 120:
                raise RuntimeError(f"OpenAI HTTP {error.code}: {message}") from None
        except (URLError, TimeoutError):
            if attempt == 3:
                raise RuntimeError("Could not reach the OpenAI Speech API.") from None
            delay = retry_delay(None, attempt)
        print(f"Retrying in {delay:.1f}s", flush=True)
        time.sleep(delay)


def samples_from(pcm):
    samples = array("h")
    samples.frombytes(pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def trim(pcm):
    samples = samples_from(pcm)
    block = RATE // 100
    active = [i for i in range(0, len(samples), block)
              if max(map(abs, samples[i:i+block])) >= 64]
    if not active:
        raise ValueError("The recording contains no detectable speech.")
    start = active[0] - round(.12 * RATE)
    end = active[-1] + block + round(.22 * RATE)
    return array("h", [0]) * max(0, -start) + samples[max(0, start):end] + array("h", [0]) * max(0, end-len(samples))


def write_wave(path, samples):
    if sys.byteorder != "little":
        samples = array("h", samples)
        samples.byteswap()
    with wave.open(str(path), "wb") as out:
        out.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(samples.tobytes())


def normalize_rms(samples):
    active = [sample for sample in samples if abs(sample) >= 64]
    rms = math.sqrt(sum(sample * sample for sample in active) / len(active))
    scale = min(32768 * 10 ** (-21/20) / rms, 32767 * 10 ** (-2/20) / max(map(abs, samples)))
    return array("h", (round(sample * scale) for sample in samples))


def loudnorm(ffmpeg, raw, out):
    target = "loudnorm=I=-19:TP=-1.5:LRA=7"
    base = [ffmpeg, "-hide_banner", "-nostdin", "-i", str(raw)]
    stats = subprocess.run(base + ["-af", target + ":print_format=json", "-f", "null", "-"],
                           check=True, capture_output=True, text=True).stderr
    measured = json.loads(stats[stats.rfind("{"):stats.rfind("}")+1])
    filters = target + ":linear=true"
    for dest, source in [("measured_I", "input_i"), ("measured_TP", "input_tp"),
                         ("measured_LRA", "input_lra"), ("measured_thresh", "input_thresh"),
                         ("offset", "target_offset")]:
        filters += f":{dest}={measured[source]}"
    subprocess.run(base + ["-y", "-af", filters, "-ar", str(RATE), "-ac", "1",
                           "-c:a", "pcm_s16le", str(out)], check=True, capture_output=True)


def valid(path):
    try:
        with wave.open(str(path), "rb") as audio:
            if (audio.getnchannels(), audio.getsampwidth(), audio.getframerate(),
                audio.getcomptype()) != (1, 2, RATE, "NONE"):
                return False
            data = audio.readframes(audio.getnframes())
            return len(data) == 2 * audio.getnframes() and any(samples_from(data))
    except (OSError, EOFError, ValueError, wave.Error):
        return False


def package(clips):
    archive = ROOT / "Museum-Guide-Ballad.zip"
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        pending = Path(tmp) / archive.name
        with ZipFile(pending, "w", compression=ZIP_DEFLATED) as zip_file:
            for clip in clips:
                if not valid(clip):
                    raise ValueError(f"Invalid recording: {clip.name}")
                zip_file.write(clip, clip.name)
        with ZipFile(pending) as zip_file:
            if zip_file.namelist() != [clip.name for clip in clips] or zip_file.testzip() is not None:
                raise ValueError("Archive verification failed.")
        pending.replace(archive)
    print(f"Verified {len(clips)} WAV files and ZIP CRCs.")
    for clip in clips:
        print(clip)
    print(archive)


def main():
    instructions, recordings = read_plan()
    folder = ROOT / "clips"
    clips = [folder / name for name, _ in recordings]
    pending = [(clip, text) for clip, (_, text) in zip(clips, recordings) if not valid(clip)]
    if pending:
        key = os.environ.get("OPENAI_API_KEY", "").strip()
        env_file = ROOT / ".env"
        if not key and env_file.is_file():
            for line in env_file.read_text(encoding="utf-8-sig").splitlines():
                name, separator, value = line.partition("=")
                if separator and name.strip() == "OPENAI_API_KEY":
                    key = value.strip().strip("'\"")
                    break
        if not key:
            with warnings.catch_warnings():
                warnings.simplefilter("error", GetPassWarning)
                key = getpass("OpenAI API key (hidden): ").strip()
        if not key:
            raise ValueError("An OpenAI API key is required.")
        folder.mkdir(exist_ok=True)
        ffmpeg = shutil.which("ffmpeg")
        print("Level matching:", "FFmpeg loudnorm" if ffmpeg else "active-speech RMS")
        for clip, text in pending:
            print(f"Generating {clip.name}", flush=True)
            samples = trim(synthesize(key, text, instructions))
            with tempfile.TemporaryDirectory(dir=folder) as tmp:
                raw, out = Path(tmp) / "raw.wav", Path(tmp) / clip.name
                if ffmpeg:
                    write_wave(raw, samples)
                    loudnorm(ffmpeg, raw, out)
                else:
                    write_wave(out, normalize_rms(samples))
                if not valid(out):
                    raise ValueError(f"Invalid output: {clip.name}")
                out.replace(clip)
    package(clips)


if __name__ == "__main__":
    try:
        main()
    except (EOFError, GetPassWarning):
        sys.exit("Run this script in an interactive PowerShell window for hidden key entry.")
    except (ValueError, RuntimeError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
