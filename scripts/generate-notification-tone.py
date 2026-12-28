from pathlib import Path
import math
import struct
import wave

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "android/app/src/main/res/raw/celik_ticaret_notification.wav"
RATE = 24000
DURATION = 1.05
# Original four-note corporate chime: warm, clear, short, and unobtrusive.
NOTES = ((523.25, 0.00, 0.29), (659.25, 0.13, 0.31), (783.99, 0.27, 0.34), (1046.50, 0.43, 0.48))
frames = []
for index in range(int(RATE * DURATION)):
    t = index / RATE
    sample = 0.0
    for frequency, start, length in NOTES:
        local = t - start
        if 0 <= local <= length:
            attack = min(1.0, local / 0.012)
            envelope = attack * math.exp(-5.2 * local / length)
            tone = (math.sin(2 * math.pi * frequency * local)
                    + 0.18 * math.sin(2 * math.pi * frequency * 2 * local)
                    + 0.045 * math.sin(2 * math.pi * frequency * 3 * local))
            sample += 0.19 * envelope * tone
    sample *= min(1.0, max(0.0, (DURATION - t) / 0.09))
    sample = max(-0.92, min(0.92, sample))
    frames.append(struct.pack("<h", int(sample * 32767)))
OUT.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(OUT), "wb") as output:
    output.setnchannels(1)
    output.setsampwidth(2)
    output.setframerate(RATE)
    output.writeframes(b"".join(frames))
print(f"Created {OUT} ({OUT.stat().st_size} bytes, {DURATION:.2f}s)")
