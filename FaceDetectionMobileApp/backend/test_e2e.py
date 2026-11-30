import httpx, json, os

img_dir = r"C:\Users\MAVIS\Downloads\ultralytics"
files = sorted(os.listdir(img_dir))

for fname in files[:5]:
    path = os.path.join(img_dir, fname)
    with open(path, "rb") as f:
        img = f.read()
    r = httpx.post("http://localhost:8000/detect", files={"file": (fname, img, "image/jpeg")}, timeout=45.0)
    d = r.json()
    faces = d.get("faces_detected", 0)
    msg = d.get("status_message", "")
    latency = d.get("latency_ms", 0)
    print(f"{fname[:50]:50} -> {faces} faces, {latency}ms")
    for x in d.get("faces", []):
        print(f"    Face {x['id']}: {x['confidence_percent']} conf")
    if faces > 0:
        break
