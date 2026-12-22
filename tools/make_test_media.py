import subprocess
from pathlib import Path

MEDIA_FOLDER = Path(__file__).resolve().parent.parent / "app" / "tests" / "media"
H264 = ["-c:v", "libx264", "-pix_fmt", "yuv420p"]
SONG = "aevalsrc='0.8*sin(2*PI*70*t)*exp(-12*mod(t,0.5))+0.08*sin(2*PI*440*t)':d=12"
SAMPLES = {
    "a.mp4": ["-f", "lavfi", "-i", "testsrc2=s=1280x720:r=30:d=5", "-f", "lavfi", "-i", "sine=f=300:d=5", *H264, "-c:a", "aac"],
    "b.mp4": ["-f", "lavfi", "-i", "mandelbrot=s=720x1280:r=30", "-t", "5", *H264],
    "partlyLabelled.mp4": ["-f", "lavfi", "-i", "smptehdbars=s=640x360:r=30:d=1", *H264, "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=2:matrix_coefficients=1"],
    "song.m4a": ["-f", "lavfi", "-i", SONG],
    "art.png": ["-f", "lavfi", "-i", "color=white:s=500x500,drawbox=x=150:y=150:w=200:h=200:color=red:t=fill", "-frames:v", "1"],
}

if __name__ == "__main__":
    MEDIA_FOLDER.mkdir(parents=True, exist_ok=True)
    for name, arguments in SAMPLES.items():
        subprocess.run(["ffmpeg", "-v", "error", "-y", *arguments, str(MEDIA_FOLDER / name)], check=True)
