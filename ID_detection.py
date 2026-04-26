# ID_detection.py

import cv2
from ultralytics import YOLO
from ID_extractor import EgyptianIDExtractor


class ID_Detection:
    def __init__(self):
        self.model     = YOLO("model/best.pt")
        self.extractor = EgyptianIDExtractor()   # ✅ now accessible as detector.extractor

    def detect(self, img):
        """Run YOLO, draw box, return cropped card (or original if nothing found)."""
        results     = self.model(img)
        cropped_img = None

        for result in results:
            for box in result.boxes:
                if box.conf[0] > 0.5:
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    cv2.rectangle(img, (x1, y1), (x2, y2), (255, 0, 0), 2)
                    cv2.putText(img, f"ID Card: {box.conf[0]:.2f}",
                                (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX,
                                0.5, (255, 0, 0), 2)
                    cropped_img = img[y1:y2, x1:x2]

        if cropped_img is None:
            print("[detect] WARNING: No ID card detected — using full image")

        return cropped_img if cropped_img is not None else img

    def extract_id_info(self, cropped_img):
        """Extract national ID and name from a cropped card image."""
        data = self.extractor.extract(cropped_img)
        return data['national_id'], data['name']