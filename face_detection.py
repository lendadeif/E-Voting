# face_detector.py

import cv2
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions


class FaceDetection:
    def __init__(self):
        self.model_path = "blaze_face_full_range.tflite"
        options = vision.FaceDetectorOptions(
            base_options=BaseOptions(model_asset_path=self.model_path)
        )
        self.detector = vision.FaceDetector.create_from_options(options)

    def detect(self, img):
        """Draw bounding box and return annotated image."""
        rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        results = self.detector.detect(mp_img)

        for detection in results.detections:
            b = detection.bounding_box
            s, e = b.origin_x, b.origin_y
            s2, e2 = s + b.width, e + b.height
            for pt1, pt2 in [((s,e),(s+20,e)), ((s,e),(s,e+20)),
                              ((s2,e),(s2-20,e)), ((s2,e),(s2,e+20)),
                              ((s,e2),(s+20,e2)), ((s,e2),(s,e2-20)),
                              ((s2,e2),(s2-20,e2)), ((s2,e2),(s2,e2-20))]:
                cv2.line(img, pt1, pt2, (255, 0, 0), 3)
        return img

    def extract_face(self, img, padding=0.2):
        """
        Detect face and return cropped face region with padding.
        Returns None if no face found.
        """
        if img is None or img.size == 0:
            print("[FaceDetection] ERROR: empty image passed to extract_face")
            return None

        rgb    = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        mp_img = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        results = self.detector.detect(mp_img)

        if not results.detections:
            print("[FaceDetection] WARNING: no face detected")
            return None

        # Pick the detection with highest confidence
        best = max(results.detections, key=lambda d: d.categories[0].score)
        b    = best.bounding_box
        h, w = img.shape[:2]

        # Apply padding
        pad_x = int(b.width  * padding)
        pad_y = int(b.height * padding)

        x1 = max(0, b.origin_x - pad_x)
        y1 = max(0, b.origin_y - pad_y)
        x2 = min(w, b.origin_x + b.width  + pad_x)
        y2 = min(h, b.origin_y + b.height + pad_y)

        cropped = img[y1:y2, x1:x2]
        print(f"[FaceDetection] face crop: ({x1},{y1}) → ({x2},{y2})  shape={cropped.shape}")
        return cropped