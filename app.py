"""
NeuralChat — Flask Backend (Speed-optimized)
Model   : facebook/blenderbot-400M-distill (greedy, warmed-up)
Avg RT  : ~3-5s on CPU after warmup
"""

import os
import re
import time
import logging
import hashlib
import threading
from datetime import datetime
from functools import wraps
from collections import defaultdict

# ── Tell HuggingFace to skip ALL network calls — use cache only ──
# This alone saves 2-3s on every startup and prevents slow HTTP checks
os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HF_DATASETS_OFFLINE"]  = "1"

from flask import Flask, request, jsonify, render_template, session
from flask_cors import CORS
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import torch

app = Flask(__name__)
app.secret_key = "neuralchat-2025"
CORS(app)

logging.basicConfig(
    level=logging.WARNING,          # Only warnings+ to keep terminal clean
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler()],
)
# Keep our chatbot logger at INFO
logger = logging.getLogger("neuralchat")
logger.setLevel(logging.INFO)

# ── Rate limiter ────────────────────────────────────────────────
_ts: dict = defaultdict(list)

def rate_limit(f):
    @wraps(f)
    def d(*a, **kw):
        ip  = request.remote_addr
        now = time.time()
        _ts[ip] = [t for t in _ts[ip] if now - t < 60]
        if len(_ts[ip]) >= 30:
            return jsonify({"error": "Too many requests."}), 429
        _ts[ip].append(now)
        return f(*a, **kw)
    return d

# ══════════════════════════════════════════════════════════════
#   MODEL — BlenderBot-400M (greedy, fast)
# ══════════════════════════════════════════════════════════════
MODEL_NAME = "facebook/blenderbot-400M-distill"
logger.info(f"⏳ Loading {MODEL_NAME} from local cache ...")

device    = torch.device("cuda" if torch.cuda.is_available() else "cpu")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, local_files_only=True)
model     = AutoModelForSeq2SeqLM.from_pretrained(MODEL_NAME, local_files_only=True)
model     = model.to(device)
model.eval()

logger.info(f"✅ BlenderBot-400M loaded on {device}")

# ── Thread lock — one inference at a time (avoids contention on CPU) ──
_gen_lock = threading.Lock()

# ── Core generation (shared by warmup + chat) ──────────────────
def _run_model(text: str) -> str:
    """Tokenize → generate → decode. Greedy, max 40 tokens = fastest."""
    inputs = tokenizer(
        [text],
        return_tensors="pt",
        truncation=True,
        max_length=128,
    ).to(device)

    with torch.inference_mode():
        ids = model.generate(
            **inputs,
            max_new_tokens=40,      # Short + fast; BlenderBot is concise by design
            min_length=4,
            do_sample=False,        # Greedy decoding — single forward pass per token
            # No beam search (num_beams=1 is default) — 2x faster than num_beams=2
            no_repeat_ngram_size=3,
            forced_eos_token_id=tokenizer.eos_token_id,
        )

    return tokenizer.decode(ids[0], skip_special_tokens=True).strip()

# ── WARMUP: eliminates the 2-3x slower first-message penalty ──
def _warmup():
    logger.info("🔥 Warming up model ...")
    try:
        _run_model("Hello!")
        logger.info("✅ Warmup done — model is hot and ready!")
    except Exception as e:
        logger.warning(f"Warmup error: {e}")

threading.Thread(target=_warmup, daemon=True).start()

# ══════════════════════════════════════════════════════════════
#   PERSONALITIES
# ══════════════════════════════════════════════════════════════
PERSONALITIES = {
    "friendly":     {"name": "Friendly Assistant", "icon": "😊"},
    "professional": {"name": "Professional",        "icon": "💼"},
    "teacher":      {"name": "Teacher Mode",        "icon": "📚"},
    "coder":        {"name": "Coding Helper",       "icon": "💻"},
}

# ══════════════════════════════════════════════════════════════
#   SESSION STORE
# ══════════════════════════════════════════════════════════════
chat_sessions: dict = {}

def get_sid() -> str:
    if "sid" not in session:
        session["sid"] = hashlib.sha256(
            f"{request.remote_addr}{time.time()}".encode()
        ).hexdigest()[:16]
    return session["sid"]

def get_cs(sid: str) -> dict:
    if sid not in chat_sessions:
        chat_sessions[sid] = {"history": [], "personality": "friendly"}
    return chat_sessions[sid]

# ══════════════════════════════════════════════════════════════
#   RESPONSE GENERATION
# ══════════════════════════════════════════════════════════════
MAX_CTX = 3   # last N user+bot pairs to include in context

def generate_response(user_msg: str, cs: dict) -> str:
    try:
        # Build context: last MAX_CTX turns, joined by BlenderBot's separator
        recent = cs["history"][-(MAX_CTX * 2):]
        parts  = [m["message"] for m in recent] + [user_msg]
        full   = "  ".join(parts)          # double-space = BlenderBot turn separator

        with _gen_lock:
            response = _run_model(full)

        return response or "I'm not sure I follow — could you rephrase that?"

    except Exception as e:
        logger.error(f"Gen error: {e}")
        return "Sorry, something went wrong. Please try again."

# ══════════════════════════════════════════════════════════════
#   ROUTES
# ══════════════════════════════════════════════════════════════

@app.route("/")
def index():
    return render_template("index.html", personalities=PERSONALITIES)


@app.route("/chat", methods=["POST"])
@rate_limit
def chat():
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Invalid request"}), 400

    msg  = re.sub(r"<[^>]+>", "", data.get("message", "").strip())
    mode = data.get("personality", "friendly")

    if not msg:
        return jsonify({"error": "Message is empty"}), 400
    if len(msg) > 400:
        return jsonify({"error": "Message too long (max 400 chars)"}), 400
    if mode not in PERSONALITIES:
        mode = "friendly"

    sid = get_sid()
    cs  = get_cs(sid)
    cs["personality"] = mode

    ts = datetime.now().strftime("%I:%M %p")
    cs["history"].append({"role": "user", "message": msg, "timestamp": ts})

    t0  = time.time()
    bot = generate_response(msg, cs)
    dt  = round(time.time() - t0, 2)

    logger.info(f"[{sid}] {dt}s | {msg[:40]!r} → {bot[:50]!r}")

    bts = datetime.now().strftime("%I:%M %p")
    cs["history"].append({"role": "bot", "message": bot, "timestamp": bts, "rt": dt})

    # Trim to last 40 messages
    if len(cs["history"]) > 40:
        cs["history"] = cs["history"][-40:]

    return jsonify({
        "response":         bot,
        "timestamp":        bts,
        "personality":      PERSONALITIES[mode]["name"],
        "personality_icon": PERSONALITIES[mode]["icon"],
        "response_time":    dt,
        "session_id":       sid,
    })


@app.route("/history",  methods=["GET"])
def history():
    cs = get_cs(get_sid())
    return jsonify({"history": cs["history"], "total": len(cs["history"])})


@app.route("/clear", methods=["POST"])
def clear():
    sid = get_sid()
    if sid in chat_sessions:
        chat_sessions[sid]["history"] = []
    return jsonify({"status": "ok"})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "model": MODEL_NAME, "device": str(device)})


# ══════════════════════════════════════════════════════════════
#   ENTRY POINT
# ══════════════════════════════════════════════════════════════
if __name__ == "__main__":
    import webbrowser

    url = "http://127.0.0.1:5000"

    def _open():
        time.sleep(1.5)
        for p in [
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ]:
            if os.path.exists(p):
                webbrowser.register("chrome", None, webbrowser.BackgroundBrowser(p))
                webbrowser.get("chrome").open(url)
                return
        webbrowser.open(url)

    threading.Thread(target=_open, daemon=True).start()
    logger.info(f"🚀 NeuralChat at {url}")
    app.run(host="127.0.0.1", port=5000, debug=False, threaded=True)
