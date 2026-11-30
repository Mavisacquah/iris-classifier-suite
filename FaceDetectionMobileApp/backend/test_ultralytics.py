"""
FaceDetect AI - Ultralytics Deployment Diagnostic Tool
Tests connection to your deployed model-3 Ultralytics YOLO endpoint before running the app.

Usage:
  python test_ultralytics.py [optional_path_to_image.jpg]
"""

from __future__ import annotations

import io
import json
import os
import sys
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv
from PIL import Image

# Load environment variables
ENV_PATH = Path(__file__).parent / ".env"
if ENV_PATH.exists():
    load_dotenv(dotenv_path=ENV_PATH)
else:
    load_dotenv()

API_KEY = os.getenv("ULTRALYTICS_API_KEY", "").strip()
ENDPOINT = os.getenv("ULTRALYTICS_ENDPOINT", "").strip()


def find_default_test_image() -> Optional[Path]:
    """Look for an existing sample image to test with."""
    candidates_dirs = [
        Path(r"C:\Users\MAVIS\Downloads\ultralytics"),
        Path(__file__).parent,
    ]
    for d in candidates_dirs:
        if d.exists() and d.is_dir():
            for ext in ("*.jpeg", "*.jpg", "*.png"):
                images = list(d.glob(ext))
                if images:
                    return images[0]
    return None


def create_synthetic_image() -> bytes:
    """Creates a temporary in-memory test image if no image is found."""
    from PIL import ImageDraw

    img = Image.new("RGB", (640, 640), color=(30, 41, 59))
    draw = ImageDraw.Draw(img)
    # Draw simple face-like shape
    draw.ellipse((220, 180, 420, 420), fill=(240, 200, 170), outline=(200, 160, 130), width=4)
    # Eyes
    draw.ellipse((270, 250, 310, 280), fill=(50, 50, 50))
    draw.ellipse((330, 250, 370, 280), fill=(50, 50, 50))
    # Mouth
    draw.arc((280, 310, 360, 360), start=0, end=180, fill=(180, 50, 50), width=4)

    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def run_test(image_path: Optional[str] = None):
    print("=" * 70)
    print("   FaceDetect AI - Ultralytics Model-3 Diagnostic Test   ")
    print("=" * 70)
    print(f"Backend .env location : {ENV_PATH.resolve()}")
    print(f"ULTRALYTICS_ENDPOINT  : {ENDPOINT or '[NOT SET]'}")
    masked_key = f"{API_KEY[:4]}...{API_KEY[-4:]}" if len(API_KEY) > 8 else (API_KEY or "[NOT SET]")
    print(f"ULTRALYTICS_API_KEY   : {masked_key}")
    print("-" * 70)

    # Validate credentials
    if not API_KEY or API_KEY == "YOUR_API_KEY":
        print("\n[!] ULTRALYTICS_API_KEY is not set or has placeholder value.")
        print("    Please open backend/.env and set your real Ultralytics API key.")
        print("    Example: ULTRALYTICS_API_KEY=your_actual_ultralytics_api_key")
        return

    if not ENDPOINT or "YOUR_DEPLOYMENT_URL" in ENDPOINT:
        print("\n[!] ULTRALYTICS_ENDPOINT is not set or has placeholder value.")
        print("    Please open backend/.env and set your real deployment endpoint.")
        print("    Example: ULTRALYTICS_ENDPOINT=https://api.ultralytics.com/v1/predict/model-3")
        return

    # Prepare image
    image_bytes: bytes
    filename: str

    if image_path:
        p = Path(image_path)
        if not p.exists():
            print(f"[!] Error: Specified image does not exist: {image_path}")
            sys.exit(1)
        filename = p.name
        with open(p, "rb") as f:
            image_bytes = f.read()
        print(f"Using provided image  : {p.resolve()} ({len(image_bytes)} bytes)")
    else:
        sample = find_default_test_image()
        if sample:
            filename = sample.name
            with open(sample, "rb") as f:
                image_bytes = f.read()
            print(f"Using sample image    : {sample.resolve()} ({len(image_bytes)} bytes)")
        else:
            filename = "synthetic_face.jpg"
            image_bytes = create_synthetic_image()
            print(f"Using generated test  : synthetic_face.jpg ({len(image_bytes)} bytes)")

    try:
        pil_img = Image.open(io.BytesIO(image_bytes))
        width, height = pil_img.size
        print(f"Image dimensions      : {width} x {height} ({pil_img.format})")
    except Exception as exc:
        print(f"[!] Failed to parse image with PIL: {exc}")
        return

    print("-" * 70)
    print(f"Sending POST request to {ENDPOINT} ...")

    files_payload = {
        "file": (filename, image_bytes, "image/jpeg"),
    }
    headers = {
        "Authorization": f"Bearer {API_KEY}",
    }

    start_time = time.time()
    try:
        with httpx.Client(timeout=35.0) as client:
            response = client.post(ENDPOINT, files=files_payload, headers=headers)
        elapsed_ms = round((time.time() - start_time) * 1000, 2)
    except httpx.TimeoutException:
        print(f"[!] Request TIMED OUT after 35 seconds.")
        print("    Ensure your model-3 deployment is active and in 'READY' status.")
        return
    except httpx.ConnectError as exc:
        print(f"[!] Connection failed: {exc}")
        print("    Verify the endpoint URL is correct and reachable.")
        return
    except Exception as exc:
        print(f"[!] Unexpected error: {exc}")
        return

    print(f"Status Code           : {response.status_code} ({response.reason_phrase})")
    print(f"Latency               : {elapsed_ms} ms")
    print("-" * 70)

    if response.status_code == 200:
        print("[SUCCESS] Connected to Ultralytics model-3 successfully!\n")
        try:
            data = response.json()
            print("Response Preview (JSON):")
            print(json.dumps(data, indent=2)[:1000])
        except Exception:
            print("Response Text:")
            print(response.text[:500])
    elif response.status_code in (401, 403):
        print(f"[ERROR {response.status_code}] Authentication Failed!")
        print("Your ULTRALYTICS_API_KEY was rejected by the server.")
        print("Please check your API key in backend/.env.")
    elif response.status_code == 404:
        print(f"[ERROR 404] Endpoint Not Found!")
        print(f"Check ULTRALYTICS_ENDPOINT: '{ENDPOINT}'. Ensure it ends with '/predict' if required.")
    else:
        print(f"[ERROR {response.status_code}] Ultralytics server responded with error:")
        print(response.text[:500])


if __name__ == "__main__":
    img_arg = sys.argv[1] if len(sys.argv) > 1 else None
    run_test(img_arg)
