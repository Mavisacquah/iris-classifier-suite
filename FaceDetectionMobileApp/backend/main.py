"""
FaceDetect AI - FastAPI Backend for Ultralytics YOLO Face Detection
Proxies image detection requests to the user's deployed Ultralytics model-3.
"""

from __future__ import annotations

import asyncio
import io
import os
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image
from pathlib import Path
from pydantic import BaseModel

# Load environment variables from .env located alongside this file or parent
_env_path = Path(__file__).parent / ".env"
if _env_path.exists():
    load_dotenv(dotenv_path=_env_path)
else:
    load_dotenv()

app = FastAPI(
    title="FaceDetect AI Backend",
    description="Backend API proxy connecting mobile application to deployed Ultralytics YOLO model-3.",
    version="1.0.0",
)

# Enable CORS for React Native, Expo Web, emulators and physical devices
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_ultralytics_config() -> Tuple[str, str, bool]:
    """Retrieve and validate Ultralytics environment variables."""
    api_key = os.getenv("ULTRALYTICS_API_KEY", "").strip()
    endpoint = os.getenv("ULTRALYTICS_ENDPOINT", "").strip()

    is_configured = bool(
        api_key
        and endpoint
        and api_key != "YOUR_API_KEY"
        and "YOUR_DEPLOYMENT_URL" not in endpoint
    )
    return api_key, endpoint, is_configured


def parse_bounding_box(
    raw_box: Any, img_width: int, img_height: int
) -> Tuple[Dict[str, float], Dict[str, float]]:
    """
    Normalizes bounding box coordinates across various Ultralytics response formats.
    Returns:
      (box_pixels, box_normalized)
    """
    x1, y1, x2, y2 = 0.0, 0.0, 0.0, 0.0

    if isinstance(raw_box, dict):
        if "x1" in raw_box and "y1" in raw_box:
            x1 = float(raw_box.get("x1", 0.0))
            y1 = float(raw_box.get("y1", 0.0))
            x2 = float(raw_box.get("x2", 0.0))
            y2 = float(raw_box.get("y2", 0.0))
        elif "x" in raw_box and "y" in raw_box:
            # Center x, y or top-left x, y with width & height
            cx = float(raw_box.get("x", 0.0))
            cy = float(raw_box.get("y", 0.0))
            w = float(raw_box.get("width", raw_box.get("w", 0.0)))
            h = float(raw_box.get("height", raw_box.get("h", 0.0)))
            x1 = cx - w / 2.0
            y1 = cy - h / 2.0
            x2 = cx + w / 2.0
            y2 = cy + h / 2.0
    elif isinstance(raw_box, (list, tuple)) and len(raw_box) >= 4:
        x1 = float(raw_box[0])
        y1 = float(raw_box[1])
        x2 = float(raw_box[2])
        y2 = float(raw_box[3])

    # Determine if coordinates are already normalized (0.0 to 1.0)
    is_normalized = (0.0 <= x1 <= 1.0) and (0.0 <= x2 <= 1.0) and (x2 > x1)

    if is_normalized and img_width > 0 and img_height > 0:
        norm_x1, norm_y1, norm_x2, norm_y2 = x1, y1, x2, y2
        pix_x1 = norm_x1 * img_width
        pix_y1 = norm_y1 * img_height
        pix_x2 = norm_x2 * img_width
        pix_y2 = norm_y2 * img_height
    else:
        pix_x1, pix_y1, pix_x2, pix_y2 = x1, y1, x2, y2
        if img_width > 0 and img_height > 0:
            norm_x1 = max(0.0, min(1.0, pix_x1 / img_width))
            norm_y1 = max(0.0, min(1.0, pix_y1 / img_height))
            norm_x2 = max(0.0, min(1.0, pix_x2 / img_width))
            norm_y2 = max(0.0, min(1.0, pix_y2 / img_height))
        else:
            norm_x1, norm_y1, norm_x2, norm_y2 = 0.0, 0.0, 1.0, 1.0

    box_pixels = {
        "x1": round(pix_x1, 2),
        "y1": round(pix_y1, 2),
        "x2": round(pix_x2, 2),
        "y2": round(pix_y2, 2),
        "width": round(max(0.0, pix_x2 - pix_x1), 2),
        "height": round(max(0.0, pix_y2 - pix_y1), 2),
    }

    box_normalized = {
        "x1": round(norm_x1, 4),
        "y1": round(norm_y1, 4),
        "x2": round(norm_x2, 4),
        "y2": round(norm_y2, 4),
        "width": round(max(0.0, norm_x2 - norm_x1), 4),
        "height": round(max(0.0, norm_y2 - norm_y1), 4),
    }

    return box_pixels, box_normalized


def extract_detections_from_ultralytics(
    data: Any, img_width: int, img_height: int
) -> List[Dict[str, Any]]:
    """
    Parses Ultralytics raw JSON response to extract detected faces,
    confidence scores, and bounding boxes.
    """
    items: List[Any] = []

    if isinstance(data, list):
        items = data
    elif isinstance(data, dict):
        if "results" in data and isinstance(data["results"], list):
            items = data["results"]
        elif "predictions" in data and isinstance(data["predictions"], list):
            items = data["predictions"]
        elif "detections" in data and isinstance(data["detections"], list):
            items = data["detections"]
        elif "images" in data and isinstance(data["images"], list) and len(data["images"]) > 0:
            first_img = data["images"][0]
            if isinstance(first_img, dict) and "results" in first_img:
                items = first_img["results"]
            elif isinstance(first_img, list):
                items = first_img
        elif "data" in data and isinstance(data["data"], list):
            items = data["data"]

    parsed_faces: List[Dict[str, Any]] = []

    for idx, item in enumerate(items, start=1):
        if not isinstance(item, dict):
            continue

        # Extract confidence
        confidence_val = item.get("confidence", item.get("conf", item.get("score", 0.0)))
        try:
            confidence = float(confidence_val)
        except (ValueError, TypeError):
            confidence = 0.0

        # Extract class name
        class_name = str(item.get("name", item.get("class_name", item.get("label", "face"))))
        class_id = item.get("class", item.get("class_id", 0))

        # Extract bounding box
        raw_box = item.get("box", item.get("bbox", item.get("coordinates", {})))
        box_pixels, box_normalized = parse_bounding_box(raw_box, img_width, img_height)

        parsed_faces.append({
            "id": idx,
            "class_name": class_name,
            "class_id": class_id,
            "confidence": round(confidence, 4),
            "confidence_percent": f"{round(confidence * 100, 1)}%",
            "box": box_pixels,
            "box_normalized": box_normalized,
        })

    # Sort faces by confidence descending
    parsed_faces.sort(key=lambda f: f["confidence"], reverse=True)
    # Re-index ids after sorting
    for i, face in enumerate(parsed_faces, start=1):
        face["id"] = i

    return parsed_faces


@app.get("/")
def root():
    """Welcome and API documentation endpoint."""
    _, _, is_configured = get_ultralytics_config()
    return {
        "service": "FaceDetect AI Backend",
        "model": "model-3 (Ultralytics YOLO Face Detection)",
        "status": "online",
        "ultralytics_configured": is_configured,
        "endpoints": {
            "health": "GET /health",
            "detect": "POST /detect",
            "docs": "GET /docs",
        },
    }


@app.get("/health")
def health():
    """Health check endpoint for mobile app connectivity verification."""
    api_key, endpoint, is_configured = get_ultralytics_config()
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "model": "model-3",
        "ultralytics": {
            "configured": is_configured,
            "endpoint": endpoint if is_configured else "Not configured (set in backend/.env)",
            "api_key_set": bool(api_key and api_key != "YOUR_API_KEY"),
        },
    }


@app.post("/detect")
async def detect_faces(file: UploadFile = File(...)):
    """
    Main face detection endpoint.
    Receives an image file from the mobile app, verifies dimensions,
    forwards to Ultralytics YOLO model-3, and returns parsed bounding boxes.
    """
    # 1. Validate file presence
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided. Please upload an image.",
        )

    # 2. Read image content
    try:
        image_bytes = await file.read()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read image file: {str(exc)}",
        ) from exc

    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image file is empty.",
        )

    # 3. Validate image format and get dimensions using PIL
    try:
        pil_image = Image.open(io.BytesIO(image_bytes))
        img_width, img_height = pil_image.size
        img_format = pil_image.format or "JPEG"
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Supported formats: JPEG, PNG, WebP.",
        ) from exc

    # 4. Check Ultralytics configuration
    api_key, endpoint, is_configured = get_ultralytics_config()

    if not is_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Ultralytics API credentials are not configured. "
                "Please open backend/.env and set ULTRALYTICS_API_KEY and ULTRALYTICS_ENDPOINT."
            ),
        )

    # 5. Send image to deployed Ultralytics endpoint
    content_type = file.content_type or f"image/{img_format.lower()}"
    files_payload = {
        "file": (file.filename, image_bytes, content_type)
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
    }

    start_time = time.time()
    last_exc: Optional[Exception] = None
    response = None

    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(
                    endpoint,
                    files=files_payload,
                    headers=headers,
                )
                elapsed_time_ms = round((time.time() - start_time) * 1000, 2)
                last_exc = None
                break
        except (httpx.ConnectError, httpx.RemoteProtocolError) as exc:
            last_exc = exc
            if attempt == 0:
                await asyncio.sleep(1.0)
                continue
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Connection to Ultralytics model timed out after 45 seconds. Please verify model-3 is ready.",
            ) from exc
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error communicating with Ultralytics API: {str(exc)}",
            ) from exc

    if last_exc is not None or response is None:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not connect to Ultralytics endpoint '{endpoint}'. Please verify the URL.",
        ) from last_exc

    # 6. Handle HTTP response status from Ultralytics
    if response.status_code == 401 or response.status_code == 403:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Ultralytics rejected the API key (401 Unauthorized). Please check ULTRALYTICS_API_KEY in backend/.env.",
        )
    elif response.status_code == 404:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ultralytics endpoint returned 404 Not Found. Check ULTRALYTICS_ENDPOINT: '{endpoint}'.",
        )
    elif response.status_code != 200:
        error_text = response.text[:300]
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ultralytics returned error status {response.status_code}: {error_text}",
        )

    # 7. Parse response JSON
    try:
        raw_data = response.json()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ultralytics returned non-JSON response: {response.text[:200]}",
        ) from exc

    # 8. Extract detected faces with normalized and pixel bounding boxes
    detected_faces = extract_detections_from_ultralytics(raw_data, img_width, img_height)
    face_count = len(detected_faces)

    if face_count == 0:
        status_message = "No faces detected in the image."
    elif face_count == 1:
        status_message = f"1 face detected with {detected_faces[0]['confidence_percent']} confidence."
    else:
        status_message = f"{face_count} faces detected in the image."

    return {
        "success": True,
        "faces_detected": face_count,
        "faces": detected_faces,
        "image": {
            "filename": file.filename,
            "width": img_width,
            "height": img_height,
            "format": img_format,
            "size_bytes": len(image_bytes),
        },
        "model_name": "model-3",
        "status_message": status_message,
        "latency_ms": elapsed_time_ms,
        "raw_response": raw_data,
    }


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    print(f"Starting FaceDetect AI Backend on http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=True)
