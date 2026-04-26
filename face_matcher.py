# face_matcher.py

import cv2
from deepface import DeepFace


class FaceMatcher:
    def __init__(self, model_name="Facenet512", threshold=0.4):
        """
        model_name options (best to fastest):
          - "Facenet512"  ← recommended, most accurate
          - "Facenet"
          - "ArcFace"
          - "VGG-Face"
        """
        self.model_name = model_name
        self.threshold  = threshold

    def match(self, id_face_img, live_face_img):
        """
        Compare two face images (numpy arrays).
        Returns dict with keys: verified, distance, confidence
        """
        if id_face_img is None or live_face_img is None:
            return {"verified": False, "distance": None,
                    "confidence": 0, "error": "Missing face image"}

        # Save temp files — DeepFace works best with file paths
        cv2.imwrite("_tmp_id_face.jpg",   id_face_img)
        cv2.imwrite("_tmp_live_face.jpg", live_face_img)

        try:
            result = DeepFace.verify(
                img1_path    = "_tmp_id_face.jpg",
                img2_path    = "_tmp_live_face.jpg",
                model_name   = self.model_name,
                detector_backend = "skip",   # ✅ we already cropped faces ourselves
                enforce_detection = False,
            )

            distance   = result["distance"]
            verified   = result["verified"]
            # Convert distance to a 0–100 confidence score
            confidence = max(0, round((1 - distance) * 100, 1))

            return {
                "verified":   verified,
                "distance":   round(distance, 4),
                "confidence": confidence,
            }

        except Exception as e:
            print(f"[FaceMatcher] ERROR: {e}")
            return {"verified": False, "distance": None, "confidence": 0, "error": str(e)}