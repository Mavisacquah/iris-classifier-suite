export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  height: number;
}

export interface NormalizedBoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  height: number;
}

export interface DetectedFace {
  id: number;
  class_name: string;
  class_id: number;
  confidence: number;
  confidence_percent: string;
  box: BoundingBox;
  box_normalized: NormalizedBoundingBox;
}

export interface ImageMetadata {
  filename: string;
  width: number;
  height: number;
  format: string;
  size_bytes?: number;
}

export interface DetectionResponse {
  success: boolean;
  faces_detected: number;
  faces: DetectedFace[];
  image: ImageMetadata;
  model_name: string;
  status_message: string;
  latency_ms?: number;
  raw_response?: any;
}

export interface DetectionHistoryItem {
  id: string;
  timestamp: number;
  imageUri: string;
  result: DetectionResponse;
}

export interface BackendHealth {
  status: string;
  timestamp: number;
  model: string;
  ultralytics: {
    configured: boolean;
    endpoint: string;
    api_key_set: boolean;
  };
}
