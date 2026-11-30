import httpx

base = 'https://predict-6b0cabda00c8a7fbb0b84ddc-dproatj77a-bq.a.run.app'
key = 'ul_30663d4e0af40dc0a2994e00a904a1732174ba69'

with open(r'C:\Users\MAVIS\Downloads\ultralytics\WhatsApp Image 2026-10-25 at 8.05.38 PM (1).jpeg', 'rb') as f:
    img = f.read()

files_payload = {'file': ('face.jpg', img, 'image/jpeg')}

tests = [
    ('Bearer header',      {'Authorization': f'Bearer {key}'}, {}),
    ('x-api-key header',   {'x-api-key': key}, {}),
    ('Bare auth header',   {'Authorization': key}, {}),
    ('api_key form field',  {}, {'api_key': key}),
    ('key form field',      {}, {'key': key}),
    ('query param api_key', {'Authorization': f'Bearer {key}'}, {}),
]

for name, hdrs, data in tests:
    try:
        f2 = {'file': ('face.jpg', img, 'image/jpeg')}
        r = httpx.post(f'{base}/predict', headers=hdrs, files=f2, data=data, timeout=15.0)
        status_text = "SUCCESS" if r.status_code == 200 else f"FAIL {r.status_code}"
        print(f"{name:25}: {status_text} - {r.text[:150]}")
    except Exception as e:
        print(f"{name:25}: ERROR - {e}")

# Also try query param
print()
r = httpx.post(f'{base}/predict?api_key={key}', files={'file': ('face.jpg', img, 'image/jpeg')}, timeout=15.0)
print(f"query ?api_key=          : {r.status_code} - {r.text[:150]}")
