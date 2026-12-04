# main.py  — replace the camera loop section

import cv2
import matplotlib.pyplot as plt
import matplotlib.animation as animation
from matplotlib.widgets import Button
from ID_detection  import ID_Detection
from face_detection import FaceDetection
from face_matcher  import FaceMatcher


def capture_live_face(face_detector):
    """
    Use matplotlib instead of cv2.imshow to preview camera
    (fixes 'function not implemented' error on headless OpenCV).
    Press SPACE or click Capture button to grab the frame.
    """
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("[camera] ERROR: Cannot open camera")
        return None

    captured_face = [None]   # list so closure can modify it
    done          = [False]

    fig, ax = plt.subplots(figsize=(7, 5))
    plt.subplots_adjust(bottom=0.15)
    ax.axis("off")
    ax.set_title("Live Camera — click Capture or press SPACE", fontsize=11)

    # Button
    btn_ax  = fig.add_axes([0.35, 0.02, 0.30, 0.07])
    btn     = Button(btn_ax, "📸  Capture", color="#4CAF50", hovercolor="#45a049")

    placeholder = ax.imshow(
        cv2.cvtColor(cap.read()[1], cv2.COLOR_BGR2RGB)
    )

    def grab_face(_event=None):
        ret, frame = cap.read()
        frame = cv2.flip(frame, 1)  # Mirror image for more natural selfie view
        if not ret:
            return
        face = face_detector.extract_face(frame)
        if face is None:
            ax.set_title("⚠️  No face detected — try again", color="red", fontsize=11)
            fig.canvas.draw()
            return
        captured_face[0] = face
        done[0]          = True
        plt.close(fig)

    def on_key(event):
        if event.key == ' ':
            grab_face()

    btn.on_clicked(grab_face)
    fig.canvas.mpl_connect('key_press_event', on_key)

    def update(_frame):
        if done[0]:
            return
        ret, frame = cap.read()
        if ret:
            placeholder.set_data(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            fig.canvas.draw_idle()

    ani = animation.FuncAnimation(fig, update, interval=50, cache_frame_data=False)
    plt.show()

    cap.release()
    return captured_face[0]


def show_results(id_face, live_face, national_id, name, match_result):
    """Display side-by-side result without cv2.imshow."""
    fig, axes = plt.subplots(1, 2, figsize=(9, 4))

    axes[0].imshow(cv2.cvtColor(id_face,   cv2.COLOR_BGR2RGB))
    axes[0].set_title("ID Card Face", fontsize=12)
    axes[0].axis("off")

    axes[1].imshow(cv2.cvtColor(live_face, cv2.COLOR_BGR2RGB))
    axes[1].set_title("Live Capture", fontsize=12)
    axes[1].axis("off")

    verified = match_result["verified"]
    status   = "✅  MATCH" if verified else "❌  NO MATCH"
    color    = "green"    if verified else "red"

    fig.suptitle(
        f"{status}  |  Confidence: {match_result['confidence']}%\n"
        f"ID: {national_id or 'Not found'}   Name: {name or 'Not found'}",
        fontsize=13, fontweight="bold", color=color
    )
    plt.tight_layout()
    plt.show()


def main():
    # ── Init ──────────────────────────────────────────────────────────
    id_detector   = ID_Detection()
    face_detector = FaceDetection()
    face_matcher  = FaceMatcher(model_name="Facenet512")

    # ── Step 1: Load & detect ID card ─────────────────────────────────
    img = cv2.imread("front id.jpg")
    if img is None:
        print("ERROR: Could not load image")
        return

    card_crop = id_detector.detect(img)
    print(f"[main] card crop shape: {card_crop.shape}")

    # ── Step 2: Extract face from ID card (left 40%) ───────────────────
    h, w      = card_crop.shape[:2]
    left_half = card_crop[:, :int(w * 0.40)]
    id_face   = face_detector.extract_face(left_half)

    if id_face is None:
        print("ERROR: Could not find face on ID card")
        return
    cv2.imwrite("id_photo.jpg", id_face)
    print(f"[main] ID face saved  shape={id_face.shape}")

    # ── Step 3: Live capture via matplotlib window ─────────────────────
    print("[main] Opening camera window...")
    live_face = capture_live_face(face_detector)

    if live_face is None:
        print("ERROR: No live face captured")
        return
    cv2.imwrite("live_capture.jpg", live_face)
    print(f"[main] Live face saved  shape={live_face.shape}")

    # ── Step 4: Extract ID text ────────────────────────────────────────
    national_id, name = id_detector.extract_id_info(card_crop)

    # ── Step 5: Match faces ────────────────────────────────────────────
    print("[main] Comparing faces...")
    match_result = face_matcher.match(id_face, live_face)

    # ── Step 6: Print report ───────────────────────────────────────────
    print("\n" + "="*45)
    print(f"  National ID : {national_id or 'Not found'}")
    print(f"  Name        : {name        or 'Not found'}")
    print(f"  Face Match  : {' YES' if match_result['verified'] else '❌ NO'}")
    print(f"  Confidence  : {match_result['confidence']}%")
    print(f"  Distance    : {match_result['distance']}")
    print("="*45 + "\n")

    # ── Step 7: Show result window ─────────────────────────────────────
    show_results(id_face, live_face, national_id, name, match_result)


if __name__ == "__main__":
    main()