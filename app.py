import sqlite3
from flask import Flask, render_template, request, redirect, jsonify, session
import os
from werkzeug.utils import secure_filename

import cv2
from ID_detection import ID_Detection
from face_detection import FaceDetection
from face_matcher import FaceMatcher
import base64
import numpy as np
# Load once at startup
id_detector   = ID_Detection()
face_detector = FaceDetection()
face_matcher  = FaceMatcher(model_name="Facenet512")

app = Flask(__name__)

app.secret_key = "e_election_secret_key"

DATABASE = "database.db"

UPLOAD_FOLDER = "static/uploads"
app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

def init_db():
    conn = sqlite3.connect(DATABASE)
    with open("schema.sql", "r", encoding="utf-8") as f:
        conn.executescript(f.read())
    conn.commit()
    conn.close()


@app.route("/")
def home():
    return render_template("shared/index.html")


@app.route("/admin/dashboard")
def admin_dashboard():
    return render_template("admin/dashboard.html")


@app.route("/admin/elections")
def admin_elections():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT * FROM elections")
    elections = cur.fetchall()

    conn.close()

    return render_template("admin/elections.html", elections=elections)


@app.route("/admin/create-election", methods=["GET", "POST"])
def create_election():
    if request.method == "POST":
        title = request.form.get("title")
        start_date = request.form.get("start_date")
        end_date = request.form.get("end_date")

        conn = sqlite3.connect(DATABASE)
        cur = conn.cursor()

        cur.execute("""
            INSERT INTO elections (title, start_date, end_date, status)
            VALUES (?, ?, ?, ?)
        """, (title, start_date, end_date, "open"))

        conn.commit()
        conn.close()

        return redirect("/admin/elections")

    return render_template("admin/create-election.html")


@app.route("/admin/election-details")
def admin_election_details():
    election_id = request.args.get("id")

    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT * FROM elections WHERE election_id = ?", (election_id,))
    election = cur.fetchone()

    cur.execute("SELECT * FROM candidates WHERE election_id = ?", (election_id,))
    candidates = cur.fetchall()

    cur.execute("""
        SELECT 
            candidates.name,
            candidates.bio,
            COUNT(votes.vote_id) AS total_votes
        FROM candidates
        LEFT JOIN votes
        ON candidates.candidate_id = votes.candidate_id
        AND votes.election_id = ?
        WHERE candidates.election_id = ?
        GROUP BY candidates.candidate_id
        ORDER BY total_votes DESC
    """, (election_id, election_id))

    results = cur.fetchall()

    conn.close()

    return render_template(
        "admin/election-details.html",
        election=election,
        candidates=candidates,
        results=results
    )
    
    
@app.route("/student/dashboard")
def student_dashboard():
    return render_template("student/dashboard.html")


@app.route("/student/elections")
def student_elections():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("SELECT * FROM elections")
    elections = cur.fetchall()

    conn.close()

    return render_template("student/elections.html", elections=elections)


# @app.route("/student/election-details", methods=["GET", "POST"])
# def student_election_details():
#     election_id = request.args.get("id")
#     voter_id = session.get("user_id")  
#     if not voter_id:
#         return redirect("/")
    
#     conn = sqlite3.connect(DATABASE)
#     conn.row_factory = sqlite3.Row
#     cur = conn.cursor()

#     if request.method == "POST":
#         candidate_id  = request.form.get("candidate_id")
        
#         id_card_image = request.files.get("id_card_image")
        
#         selfie_b64=request.form.get("selfie_image_b64")

#         if not  id_card_image or not selfie_b64:
#             conn.close()
#             return "ID card image, and selfie are required"

#         card_filename   = secure_filename(id_card_image.filename)

#         card_path   = os.path.join(app.config["UPLOAD_FOLDER"], card_filename)

#         id_card_image.save(card_path)

#         header, encoded = selfie_b64.split(",", 1)
#         selfie_bytes    = base64.b64decode(encoded)
#         selfie_arr      = np.frombuffer(selfie_bytes, dtype=np.uint8)
#         selfie          = cv2.imdecode(selfie_arr, cv2.IMREAD_COLOR)

#         img       = cv2.imread(card_path)
#         card_crop = id_detector.detect(img)

#         h, w      = card_crop.shape[:2]
#         left_half = card_crop[:, :int(w * 0.40)]   
#         id_face   = face_detector.extract_face(left_half)

#         if id_face is None:
#             conn.close()
#             return "Could not detect face on ID card"

#         # ── Step 3: Extract face from selfie ─────────────────
#         # selfie    = cv2.imread(selfie_path)
#         live_face = face_detector.extract_face(selfie)

#         if live_face is None:
#             conn.close()
#             return "Could not detect face in selfie"

#         match_result = face_matcher.match(id_face, live_face)
#         print(f"[auth] face match={match_result['verified']}  confidence={match_result['confidence']}%")

#         if not match_result["verified"]:
#             conn.close()
#             return f"Face verification failed (confidence: {match_result['confidence']}%)"

#         cur.execute("""
#             SELECT * FROM votes WHERE voter_id = ? AND election_id = ?
#         """, (voter_id, election_id))

#         if not cur.fetchone():
#             cur.execute("""
#                 INSERT INTO votes (voter_id, candidate_id, election_id)
#                 VALUES (?, ?, ?)
#             """, (voter_id, candidate_id, election_id))
#             conn.commit()

#         conn.close()
#         return redirect(f"/student/election-details?id={election_id}")

#     cur.execute("SELECT * FROM elections WHERE election_id = ?", (election_id,))
#     election = cur.fetchone()
#     cur.execute("SELECT * FROM candidates WHERE election_id = ?", (election_id,))
#     candidates = cur.fetchall()
#     conn.close()

#     return render_template("student/election-details.html",
#                            election=election, candidates=candidates)

# @app.route("/student/election-details", methods=["GET", "POST"])
# def student_election_details():
#     election_id = request.args.get("id")
#     voter_id = session.get("user_id")  
#     if not voter_id:
#         return redirect("/")
    
#     conn = sqlite3.connect(DATABASE)
#     conn.row_factory = sqlite3.Row
#     cur = conn.cursor()

#     if request.method == "POST":
#         candidate_id  = request.form.get("candidate_id")
#         id_card_image = request.files.get("id_card_image")
#         selfie_b64    = request.form.get("selfie_image_b64")

#         if not id_card_image or not selfie_b64:
#             conn.close()
#             return "ID card image and selfie are required"

#         filename   = secure_filename(id_card_image.filename)
#         image_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
#         id_card_image.save(image_path)

#         # ── YOUR VERIFICATION CODE ────────────────────────────
#         header, encoded = selfie_b64.split(",", 1)
#         selfie          = cv2.imdecode(
#                             np.frombuffer(base64.b64decode(encoded), dtype=np.uint8),
#                             cv2.IMREAD_COLOR)

#         card_crop = id_detector.detect(cv2.imread(image_path))
#         h, w      = card_crop.shape[:2]
#         id_face   = face_detector.extract_face(card_crop[:, :int(w * 0.40)])
#         live_face = face_detector.extract_face(selfie)

#         is_verified = False
#         if id_face is not None and live_face is not None:
#             match_result = face_matcher.match(id_face, live_face)
#             is_verified  = match_result["verified"]
#             print(f"[auth] match={is_verified}  confidence={match_result['confidence']}%")
#         # ─────────────────────────────────────────────────────

#         if not is_verified:
#             conn.close()
#             return "ID verification failed"

#         cur.execute("""
#             SELECT * FROM votes
#             WHERE voter_id = ? AND election_id = ?
#         """, (voter_id, election_id))

#         already_voted = cur.fetchone()

#         if not already_voted:
#             cur.execute("""
#                 INSERT INTO votes (voter_id, candidate_id, election_id)
#                 VALUES (?, ?, ?)
#             """, (voter_id, candidate_id, election_id))
#             conn.commit()

#         conn.close()
#         return redirect(f"/student/election-details?id={election_id}")

#     cur.execute("SELECT * FROM elections WHERE election_id = ?", (election_id,))
#     election = cur.fetchone()
#     cur.execute("SELECT * FROM candidates WHERE election_id = ?", (election_id,))
#     candidates = cur.fetchall()
#     conn.close()

#     return render_template("student/election-details.html",
#                            election=election, candidates=candidates)
@app.route("/student/election-details", methods=["GET", "POST"])
def student_election_details():
    election_id = request.args.get("id")
    voter_id = session.get("user_id")  
    if not voter_id:
        return redirect("/")
    
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    if request.method == "POST":
        candidate_id  = request.form.get("candidate_id")
        id_card_image = request.files.get("id_card_image")
        selfie_b64    = request.form.get("selfie_image_b64")

        if not id_card_image or not selfie_b64:
            conn.close()
            return "ID card image and selfie are required"

        filename   = secure_filename(id_card_image.filename)
        image_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
        id_card_image.save(image_path)

        # ── YOUR VERIFICATION CODE ────────────────────────────
        header, encoded = selfie_b64.split(",", 1)
        selfie          = cv2.imdecode(
                            np.frombuffer(base64.b64decode(encoded), dtype=np.uint8),
                            cv2.IMREAD_COLOR)

        card_crop = id_detector.detect(cv2.imread(image_path))
        h, w      = card_crop.shape[:2]
        id_face   = face_detector.extract_face(card_crop[:, :int(w * 0.40)])
        live_face = face_detector.extract_face(selfie)

        is_verified = False
        if id_face is not None and live_face is not None:
            match_result = face_matcher.match(id_face, live_face)
            is_verified  = match_result["verified"]
            print(f"[auth] match={is_verified}  confidence={match_result['confidence']}%")
        # ─────────────────────────────────────────────────────

        if not is_verified:
            conn.close()
            return "ID verification failed"

        cur.execute("""
            SELECT * FROM votes
            WHERE voter_id = ? AND election_id = ?
        """, (voter_id, election_id))

        already_voted = cur.fetchone()

        if not already_voted:
            cur.execute("""
                INSERT INTO votes (voter_id, candidate_id, election_id)
                VALUES (?, ?, ?)
            """, (voter_id, candidate_id, election_id))
            conn.commit()

        conn.close()
        return redirect(f"/student/election-details?id={election_id}")

    # ✅ GET — pass already_voted to template so the button shows correctly
    cur.execute("SELECT * FROM elections WHERE election_id = ?", (election_id,))
    election = cur.fetchone()

    cur.execute("SELECT * FROM candidates WHERE election_id = ?", (election_id,))
    candidates = cur.fetchall()

    # ✅ Check if already voted for the GET request too
    cur.execute("""
        SELECT * FROM votes WHERE voter_id = ? AND election_id = ?
    """, (voter_id, election_id))
    already_voted = cur.fetchone()

    conn.close()

    return render_template("student/election-details.html",
                           election=election,
                           candidates=candidates,
                           already_voted=already_voted)  # ✅ was missing
@app.route("/auth/login", methods=["POST"])
def login():
    data = request.get_json()

    university_id = data.get("university_id")
    national_id = data.get("national_id")

    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cur = conn.cursor()

    cur.execute("""
        SELECT * FROM users
        WHERE email = ? AND password = ?
    """, (university_id, national_id))

    user = cur.fetchone()
    conn.close()

    if not user:
        return jsonify({"message": "بيانات الدخول غير صحيحة"}), 401

    session["user_id"] = user["user_id"]
    session["role"] = user["role"]
    session["name"] = user["name"]

    return jsonify({
        "token": "real_session",
        "role": user["role"],
        "user_id": user["user_id"],
        "name": user["name"]
    })
    
    
if __name__ == "__main__":
    init_db()
    app.run(debug=True, use_reloader=False)