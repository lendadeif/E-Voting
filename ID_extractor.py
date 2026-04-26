
import cv2
import easyocr
import re
import numpy as np


class EgyptianIDExtractor:
    def __init__(self):
        self.reader = easyocr.Reader(['ar', 'en'], gpu=False)


    @staticmethod
    def safe_crop(img, y1_pct, y2_pct, x1_pct, x2_pct):
       
        h, w = img.shape[:2]
        y1, y2 = int(h * y1_pct), int(h * y2_pct)
        x1, x2 = int(w * x1_pct), int(w * x2_pct)

        y1, y2 = max(0, y1), min(h, y2)
        x1, x2 = max(0, x1), min(w, x2)

        if y2 <= y1 or x2 <= x1:
            return None

        region = img[y1:y2, x1:x2]
        return region if region.size > 0 else None

    def preprocess(self, img):
        if img is None or img.size == 0:
            raise ValueError("preprocess() received an empty image")

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) if len(img.shape) == 3 else img.copy()
        gray = cv2.resize(gray, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
        denoised = cv2.fastNlMeansDenoising(gray, h=15)
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        return clahe.apply(denoised)

    def crop_regions(self, card_img):
        
        name_region = self.safe_crop(card_img, 0.28, 0.48, 0.38, 0.98)

        id_region = self.safe_crop(card_img, 0.63, 0.90, 0.40, 0.98)

        return name_region, id_region

    # @staticmethod
    # def normalize_digits(text):
    #     """Convert Arabic-Indic ٠–٩ to Western 0–9."""
    #     for i, ch in enumerate('٠١٢٣٤٥٦٧٨٩'):
    #         text = text.replace(ch, str(i))
    #     return text
    def normalize_digits(self, text):
        arabic = '٠١٢٣٤٥٦٧٨٩'
        for i, ch in enumerate(arabic):
            text = text.replace(ch, str(i))
        return text.replace(' ', '')

    # def extract_national_id(self, text_list):
    #     """
    #     Card has TWO number sequences in the same row:
    #     - Date of birth:  ٢٠٠٤/٠٧/٢٧  → 8 digits after stripping
    #     - National ID:    ٣٠٤٠٧٢٧١١٠٠٧٢٥ → 14 digits

    #     Strategy: find the 14-digit sequence inside all digits combined.
    #     If we accidentally include the date, the 14-digit ID still appears
    #     as a contiguous run after normalization.
    #     """
    #     combined = ' '.join(text_list)
    #     combined = self.normalize_digits(combined)
    #     digits   = re.sub(r'\D', '', combined)
    #     print(f"[extractor] combined digits ({len(digits)}): {digits}")

    #     match = re.search(r'\d{14}', digits)
    #     if match:
    #         return match.group()

    #     # ✅ Fallback: OCR may have dropped a digit — try 13-digit run
    #     #    and validate using Egyptian NID structure:
    #     #    digit[0]   = century (2=1900s, 3=2000s)
    #     #    digits[1:7] = YYMMDD
    #     match13 = re.search(r'[23]\d{12,13}', digits)
    #     if match13:
    #         candidate = match13.group()
    #         print(f"[extractor] partial NID candidate: {candidate}")
    #         return candidate if len(candidate) == 14 else None

    #     print(f"[extractor] WARNING: only {len(digits)} digits, need 14")
    #     return None
    def is_valid_egyptian_id(self, nid):

        if len(nid) != 14:
            return False

        # check first digit (century)
        if nid[0] not in ['2', '3']:
            return False

        # extract date
        yy = int(nid[1:3])
        mm = int(nid[3:5])
        dd = int(nid[5:7])

        # basic validation
        if not (1 <= mm <= 12):
            return False
        if not (1 <= dd <= 31):
            return False

        return True
    # def extract_national_id(self, text_list):

    #     combined = ''.join(text_list)
    #     combined = self.normalize_digits(combined)

    #     digits = re.sub(r'\D', '', combined)
    #     print(f"[extractor] combined digits ({len(digits)}): {digits}")

    #     # ✅ Try all 14-digit windows
    #     for i in range(len(digits) - 13):
    #         candidate = digits[i:i+14]

    #         if self.is_valid_egyptian_id(candidate):
    #             print(f"[extractor] valid NID found: {candidate}")
    #             return candidate

    #     print("[extractor] No valid ID found")
    #     return None
    def extract_national_id(self, text_list):
        combined = ''.join(text_list)
        combined = self.normalize_digits(combined)
        digits   = re.sub(r'\D', '', combined)
        print(f"[extractor] combined digits ({len(digits)}): {digits}")

        # ✅ Try normal order first
        for i in range(len(digits) - 13):
            candidate = digits[i:i+14]
            if self.is_valid_egyptian_id(candidate):
                print(f"[extractor] valid NID (normal order): {candidate}")
                return candidate

        # ✅ Try REVERSED order — Arabic RTL causes OCR to reverse digit chunks
        reversed_digits = digits[::-1]
        print(f"[extractor] trying reversed: {reversed_digits}")
        for i in range(len(reversed_digits) - 13):
            candidate = reversed_digits[i:i+14]
            if self.is_valid_egyptian_id(candidate):
                print(f"[extractor] valid NID (reversed): {candidate}")
                return candidate

        # ✅ Try reversing each OCR chunk separately, then joining
        # e.g. ['٢٥ ٧٠٠', '١١٧٢٧٠٤٠٣'] → reverse each → join
        chunk_reversed = ''.join(
            self.normalize_digits(chunk)[::-1] for chunk in reversed(text_list)
        )
        chunk_reversed = re.sub(r'\D', '', chunk_reversed)
        print(f"[extractor] trying chunk-reversed: {chunk_reversed}")
        for i in range(len(chunk_reversed) - 13):
            candidate = chunk_reversed[i:i+14]
            if self.is_valid_egyptian_id(candidate):
                print(f"[extractor] valid NID (chunk-reversed): {candidate}")
                return candidate

        # ✅ Fallback: recover missing leading digit
        for digit_str in [digits, reversed_digits, chunk_reversed]:
            if len(digit_str) >= 13:
                for prefix in ['3', '2']:
                    candidate = prefix + digit_str[:13]
                    if self.is_valid_egyptian_id(candidate):
                        print(f"[extractor] recovered with prefix '{prefix}': {candidate}")
                        return candidate

        print(f"[extractor] No valid ID found")
        return None
    def clean_arabic_name(self, text_list):
        BLACKLIST = {
            # exact card header words
            'بطاقة', 'تحقيق', 'الشخصية', 'جمهورية', 'العربية',
            'مصر', 'الجنسية', 'الديانة', 'مسلم', 'مسيحي',
            'الحالة', 'الاجتماعية', 'متزوج', 'أعزب',
            'بطافه', 'حفيق', 'السحصيه', 'بطاقه', 'تحقيق',
        }
        ADDRESS_HINTS = {'ق', 'ش', 'ارضى', 'راس', 'البر', 'دمياط', 'شارع'}

        name_lines = []
        for text in text_list:
            arabic = re.sub(r'[^\u0600-\u06FF\s]', '', text).strip()
            if not arabic:
                continue
            words = arabic.split()
            # ✅ skip if ANY word is blacklisted
            if any(w in BLACKLIST for w in words):
                continue
            if any(w in ADDRESS_HINTS for w in words):
                continue
            name_lines.append(arabic)

        if not name_lines:
            return None

        return ' '.join(name_lines)

    def debug_regions(self, card_img, save_prefix="debug"):
        """Save cropped regions as images so you can verify the crops."""
        name_region, id_region = self.crop_regions(card_img)
        for label, region in [("name", name_region), ("id", id_region)]:
            if region is not None:
                path = f"{save_prefix}_{label}.png"
                cv2.imwrite(path, region)
                print(f"[debug] saved {path}  shape={region.shape}")
            else:
                print(f"[debug] {label} region is EMPTY — adjust crop ratios")
    def extract(self, card_img):
        if card_img is None or card_img.size == 0:
            raise ValueError("extract() received an empty card image.")

        print(f"[extractor] card_img shape: {card_img.shape}")
        name_region, id_region = self.crop_regions(card_img)

        # --- ID number ---
        national_id = None
        if id_region is not None:
            id_pre     = self.preprocess(id_region)
            id_flipped = cv2.flip(id_pre, 1)              # ✅ flip for RTL
            cv2.imwrite("debug_id_flipped.png", id_flipped)

            id_texts = self.reader.readtext(
                id_flipped,
                allowlist='٠١٢٣٤٥٦٧٨٩',
                detail=0,
                paragraph=True,
                x_ths=0.5,
                width_ths=0.8,
            )
            print(f"[extractor] raw ID OCR (flipped)  : {id_texts}")

            text_list_fixed = [t[::-1] for t in id_texts]  # ✅ reverse each chunk
            print(f"[extractor] corrected chunks       : {text_list_fixed}")

            national_id = self.extract_national_id(text_list_fixed)
        else:
            print("[extractor] WARNING: id_region is empty")
            id_texts = []

        # --- Name ---
        name = None
        if name_region is not None:
            name_pre   = self.preprocess(name_region)
            name_texts = self.reader.readtext(name_pre, detail=1)
            raw_name   = [r[1] for r in name_texts]
            print(f"[extractor] raw Name OCR           : {raw_name}")
            name = self.clean_arabic_name(raw_name)
        else:
            print("[extractor] WARNING: name_region is empty")
            raw_name = []

        return {
            'national_id':    national_id,
            'name':           name,
            'raw_id_texts':   id_texts,
            'raw_name_texts': raw_name,
        }
    # def extract(self, card_img):
    #     if card_img is None or card_img.size == 0:
    #         raise ValueError("extract() received an empty card image. "
    #                          "Check that YOLO detection returned a valid crop.")

    #     print(f"[extractor] card_img shape: {card_img.shape}")

    #     name_region, id_region = self.crop_regions(card_img)

    #     # --- ID number ---
    #     national_id = None
    #     if id_region is not None:
    #         id_pre   = self.preprocess(id_region)
    #         id_texts = self.reader.readtext(
    #             id_pre,
    #             allowlist='0123456789٠١٢٣٤٥٦٧٨٩',
    #             detail=0,
    #             paragraph=True
    #         )
    #         raw_id = [r[1] for r in id_texts]
    #         print(f"[extractor] raw ID OCR  : {raw_id}")
    #         national_id = self.extract_national_id(raw_id)
    #     else:
    #         print("[extractor] WARNING: id_region is empty — check crop ratios")
    #         raw_id = []

    #     # --- Name ---
    #     name = None
    #     if name_region is not None:
    #         name_pre   = self.preprocess(name_region)
    #         name_texts = self.reader.readtext(name_pre, detail=1)
    #         raw_name   = [r[1] for r in name_texts]
    #         print(f"[extractor] raw Name OCR: {raw_name}")
    #         name = self.clean_arabic_name(raw_name)
    #     else:
    #         print("[extractor] WARNING: name_region is empty — check crop ratios")
    #         raw_name = []

    #     return {
    #         'national_id':     national_id,
    #         'name':            name,
    #         'raw_id_texts':    raw_id,
    #         'raw_name_texts':  raw_name,
    #     }