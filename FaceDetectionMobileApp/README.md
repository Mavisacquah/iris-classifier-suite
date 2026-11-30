# FaceDetect AI - Mobile Application & FastAPI Backend

A complete, modern, professional face detection mobile application built with **React Native**, **Expo**, **TypeScript**, and a **FastAPI** Python backend connected to an **Ultralytics YOLO** deployed model (`model-3`).

---

## 📱 Features

- **Real-Time Camera Capture**: Snap photos directly within the app using the device's camera.
- **Gallery Upload**: Pick single portraits or crowded group photos from your camera roll.
- **Ultralytics YOLO Integration**: Securely forwards images to your deployed `model-3` endpoint via an authenticated FastAPI proxy.
- **Pixel-Perfect Bounding Boxes**: Automatically scales and aligns bounding box rectangles to match any mobile screen size and aspect ratio.
- **Confidence Scores & Face Count**: Displays exact percentage confidence for every detected face and the total face count.
- **Clean Photo vs. AI Overlay Toggle**: Switch instantly between the raw photo and the bounding box visualization.
- **Offline Local History**: Stores previous detection sessions on the device using `AsyncStorage`.
- **Zero-Exposure Security**: Your Ultralytics API key is kept completely secret in the backend and is never bundled into the mobile app.

---

## 📂 Project Structure

```text
FaceDetectionMobileApp/
├── backend/
│   ├── .env                 # Enter your Ultralytics credentials here
│   ├── .env.example         # Example configuration template
│   ├── main.py              # FastAPI server proxying requests to Ultralytics
│   ├── requirements.txt     # Python dependencies (FastAPI, httpx, pillow, etc.)
│   └── venv/                # Python virtual environment
├── mobile/
│   ├── app/
│   │   ├── HomeScreen.tsx           # Welcome, features & quick launch
│   │   ├── ImageSelectionScreen.tsx # Camera & Gallery pickers with permissions
│   │   ├── DetectionScreen.tsx      # Image preview & AI inference loader
│   │   ├── ResultsScreen.tsx        # Bounding box overlay & face breakdown
│   │   └── HistoryScreen.tsx        # Local detection history viewer
│   ├── components/
│   │   ├── BoundingBoxOverlay.tsx   # Dynamic bounding box scaling engine
│   │   └── BackendConfigModal.tsx   # Live connection tester & URL switcher
│   ├── services/
│   │   ├── api.ts                   # Backend communication & health check
│   │   └── storage.ts               # Local AsyncStorage management
│   ├── types/
│   │   └── detection.ts             # TypeScript interfaces for API schemas
│   ├── assets/                      # App icon, splash screen & branding
│   ├── App.tsx                      # Root navigation and state coordinator
│   ├── app.json                     # Expo configuration (iOS & Android permissions)
│   ├── package.json                 # Mobile dependencies
│   └── tsconfig.json                # TypeScript configuration
├── .gitignore
└── README.md
```

---

## 🔑 Step 1: Configure Your Ultralytics Credentials

Open the file `backend/.env` in a text editor:

```env
ULTRALYTICS_API_KEY=YOUR_API_KEY
ULTRALYTICS_ENDPOINT=YOUR_DEPLOYMENT_URL/predict

HOST=0.0.0.0
PORT=8000
```

1. Replace `YOUR_API_KEY` with your actual **Ultralytics Hub API Key** (found in your Ultralytics Hub account settings).
2. Replace `YOUR_DEPLOYMENT_URL/predict` with the prediction URL of your deployed **model-3** (e.g. `https://api.ultralytics.com/v1/predict/model-3`).
3. Save the file.

---

## 🚀 Step 2: Start the FastAPI Backend

Open a terminal in the `FaceDetectionMobileApp/backend` folder:

```bash
cd FaceDetectionMobileApp/backend
```

Activate the virtual environment:
- **Windows (PowerShell)**:
  ```powershell
  .\venv\Scripts\Activate.ps1
  ```
- **macOS / Linux**:
  ```bash
  source venv/bin/activate
  ```

Run the backend server:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

You should see:
```text
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Application startup complete.
```

- **Health Check**: Open [http://localhost:8000/health](http://localhost:8000/health) in your browser.
- **Interactive API Docs**: Open [http://localhost:8000/docs](http://localhost:8000/docs).

---

## 📲 Step 3: Run the Mobile Application (Expo)

Open a second terminal window:

```bash
cd FaceDetectionMobileApp/mobile
```

Start the Expo development server:
```bash
npx expo start
```

### How to Run on Different Devices:

1. **Physical iPhone / Android Phone (Recommended)**:
   - Install **Expo Go** from the App Store (iOS) or Google Play Store (Android).
   - Make sure your phone and computer are on the **same Wi-Fi network**.
   - Scan the QR code shown in the terminal using your phone camera (iOS) or the Expo Go app (Android).
   - In the app, tap the **"Check URL" / "API Ready"** button in the top right and set your computer's local Wi-Fi IP address (e.g. `http://192.168.1.100:8000`).

2. **Android Emulator**:
   - Press `a` in the terminal to launch on your running Android emulator.
   - The app automatically connects to `http://10.0.2.2:8000` (the Android emulator loopback to your PC).

3. **iOS Simulator (macOS)**:
   - Press `i` in the terminal to open the iOS simulator.

4. **Web Browser (Instant Testing)**:
   - Press `w` in the terminal to open the app directly in your desktop browser.

---

## 🧪 Testing Face Detection

1. Open the app on your phone or emulator.
2. Tap **"Start Face Detection"**.
3. Choose **"Take Photo with Camera"** or **"Upload from Gallery"**.
4. Tap **"Detect Faces with model-3"**.
5. The app will securely upload the photo to the FastAPI backend, which sends it to your deployed Ultralytics YOLO model.
6. The app renders bounding boxes with confidence scores around each detected face!
7. Tap the toggle switch at the bottom of the image to compare the AI bounding boxes with the clean original photo.
8. Your scan is automatically saved to the **History** screen so you can review it anytime offline.

---

## 🛡️ Security Best Practices

- The mobile app **never** communicates directly with Ultralytics using secret credentials.
- The backend acts as a secure, authenticated proxy.
- Images are processed in memory and never permanently written to server storage.
