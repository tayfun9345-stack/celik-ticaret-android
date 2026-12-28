from pathlib import Path
import hashlib
import subprocess
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "android/app/src/main/res/raw/celik_ticaret_notification.wav"
SOURCE = ROOT / ".celik-ticaret-approved-sonic-logo.mp3"
URL = "https://d2ol7oe51mr4n9.cloudfront.net/user_2yaeEJTKRrXSsqNohWuLAX2rcXx/7cf72d63-2ed9-43b1-8f00-6b9755956308.mp3"
EXPECTED_SHA256 = "a8b8bd530187abcf949eae32a0a961918b301eb4a0844c3a82935f7166637b18"

with urllib.request.urlopen(URL, timeout=60) as response:
    SOURCE.write_bytes(response.read())

actual = hashlib.sha256(SOURCE.read_bytes()).hexdigest()
if actual != EXPECTED_SHA256:
    SOURCE.unlink(missing_ok=True)
    raise SystemExit(f"Approved notification audio integrity check failed: {actual}")

OUT.parent.mkdir(parents=True, exist_ok=True)
try:
    subprocess.run([
        "ffmpeg", "-y", "-i", str(SOURCE), "-ac", "1", "-ar", "24000",
        "-sample_fmt", "s16", "-af", "loudnorm=I=-18:TP=-1.0:LRA=7",
        str(OUT)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
finally:
    SOURCE.unlink(missing_ok=True)

if not OUT.is_file() or OUT.stat().st_size < 100000:
    raise SystemExit("Generated notification WAV is missing or unexpectedly small.")
print(f"Created approved Çelik Ticaret voice + music notification: {OUT} ({OUT.stat().st_size} bytes)")
