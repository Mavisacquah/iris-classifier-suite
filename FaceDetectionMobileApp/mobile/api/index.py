"""
Vercel Python Serverless Function - FaceDetect AI Backend (Mavis2 / model-3)
Proxies image detection requests to Ultralytics YOLO model-3 securely.
"""

from __future__ import annotations

import asyncio
import io
import os
import time
from typing import Any, Dict, List, Tuple

import httpx
from fastapi import APIRouter, FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

app = FastAPI(
    title="FaceDetect AI Vercel API",
    description="Serverless FastAPI proxy for Mavis2 / Ultralytics model-3.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_ultralytics_config() -> Tuple[str, str, bool]:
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
    x1, y1, x2, y2 = 0.0, 0.0, 0.0, 0.0

    if isinstance(raw_box, dict):
        if "x1" in raw_box and "y1" in raw_box:
            x1 = float(raw_box.get("x1", 0.0))
            y1 = float(raw_box.get("y1", 0.0))
            x2 = float(raw_box.get("x2", 0.0))
            y2 = float(raw_box.get("y2", 0.0))
        elif "x" in raw_box and "y" in raw_box:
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

    is_normalized = (0.0 <= x1 <= 1.0) and (0.0 <= x2 <= 1.0) and (x2 > x1)

    if is_normalized and img_width > 0 and img_height > 0:
        norm_x1, norm_y1, norm_x2, norm_y2 = x1, y1, x2, y2
        pix_x1, pix_y1 = norm_x1 * img_width, norm_y1 * img_height
        pix_x2, pix_y2 = norm_x2 * img_width, norm_y2 * img_height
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


def extract_detections(data: Any, img_width: int, img_height: int) -> List[Dict[str, Any]]:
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
        confidence_val = item.get("confidence", item.get("conf", item.get("score", 0.0)))
        try:
            confidence = float(confidence_val)
        except (ValueError, TypeError):
            confidence = 0.0

        class_name = str(item.get("name", item.get("class_name", item.get("label", "Mavis"))))
        class_id = item.get("class", item.get("class_id", 0))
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

    parsed_faces.sort(key=lambda f: f["confidence"], reverse=True)
    for i, face in enumerate(parsed_faces, start=1):
        face["id"] = i
    return parsed_faces


router = APIRouter()


@router.get("/")
def root():
    _, _, is_configured = get_ultralytics_config()
    return {
        "service": "FaceDetect AI Backend (Mavis2 Dataset)",
        "model": "model-3 (Ultralytics YOLO)",
        "status": "online",
        "ultralytics_configured": is_configured,
    }


@router.get("/health")
def health():
    api_key, endpoint, is_configured = get_ultralytics_config()
    return {
        "status": "healthy",
        "timestamp": time.time(),
        "model": "model-3",
        "dataset": "mavis2",
        "ultralytics": {
            "configured": is_configured,
            "endpoint": endpoint if is_configured else "Not configured",
            "api_key_set": bool(api_key and api_key != "YOUR_API_KEY"),
        },
    }


@router.post("/detect")
async def detect_faces(file: UploadFile = File(...)):
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided.",
        )

    image_bytes = await file.read()
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image file is empty.",
        )

    try:
        pil_image = Image.open(io.BytesIO(image_bytes))
        img_width, img_height = pil_image.size
        img_format = pil_image.format or "JPEG"
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image format. Supported formats: JPEG, PNG, WebP.",
        ) from exc

    api_key, endpoint, is_configured = get_ultralytics_config()
    if not is_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Ultralytics API credentials are not configured in Vercel environment variables.",
        )

    content_type = file.content_type or f"image/{img_format.lower()}"
    files_payload = {"file": (file.filename, image_bytes, content_type)}
    headers = {"Authorization": f"Bearer {api_key}"}

    start_time = time.time()
    last_exc = None
    response = None

    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=45.0) as client:
                response = await client.post(endpoint, files=files_payload, headers=headers)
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
                detail="Connection to Ultralytics model timed out after 45 seconds.",
            ) from exc
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Error communicating with Ultralytics API: {str(exc)}",
            ) from exc

    if last_exc is not None or response is None:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not connect to Ultralytics endpoint '{endpoint}'.",
        ) from last_exc

    if response.status_code in (401, 403):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Ultralytics rejected the API key.",
        )
    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Ultralytics returned status {response.status_code}: {response.text[:300]}",
        )

    raw_data = response.json()
    detected_faces = extract_detections(raw_data, img_width, img_height)
    face_count = len(detected_faces)

    if face_count == 0:
        status_message = "No faces detected in the image."
    elif face_count == 1:
        status_message = f"1 face detected ({detected_faces[0]['class_name']}) with {detected_faces[0]['confidence_percent']} confidence."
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


app.include_router(router)
app.include_router(router, prefix="/api")
