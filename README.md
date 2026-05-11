# NeuralChat 🧠 — Generative AI Chatbot

<div align="center">

![Python](https://img.shields.io/badge/Python-3.9%2B-blue?style=for-the-badge&logo=python)
![Flask](https://img.shields.io/badge/Flask-3.x-black?style=for-the-badge&logo=flask)
![HuggingFace](https://img.shields.io/badge/HuggingFace-BlenderBot-orange?style=for-the-badge&logo=huggingface)
![PyTorch](https://img.shields.io/badge/PyTorch-2.x-red?style=for-the-badge&logo=pytorch)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**A production-quality Generative AI Chatbot powered by Facebook BlenderBot-400M**  
*Runs 100% locally · No API key needed · Fast responses · Beautiful dark UI*

</div>

---

## 📸 Preview

> Dark glassmorphism UI with sidebar, personality modes, typewriter animation, and markdown support.

---

## ✨ Features

| Feature | Status |
|---|---|
| BlenderBot-400M (Facebook / Hugging Face) | ✅ |
| Multi-turn conversation memory | ✅ |
| 4 AI Personality Modes | ✅ |
| Typewriter word-by-word animation | ✅ |
| Markdown + Code Syntax Highlighting | ✅ |
| Dark Glassmorphism UI | ✅ |
| Typing indicator & loading spinner | ✅ |
| Copy response button | ✅ |
| Export chat as `.txt` | ✅ |
| Rate limiting (30 req/min) | ✅ |
| Background model warmup (fast first reply) | ✅ |
| Offline mode (no internet after first run) | ✅ |
| Responsive / Mobile-friendly | ✅ |
| LocalStorage chat persistence | ✅ |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **AI Model** | `facebook/blenderbot-400M-distill` (Hugging Face) |
| **Backend** | Python 3.9+ · Flask 3.x |
| **ML Framework** | PyTorch 2.x · Hugging Face Transformers 5.x |
| **Frontend** | HTML5 · Vanilla CSS · Vanilla JavaScript |
| **Libraries** | marked.js (Markdown) · highlight.js (Code) |

---

## 📁 Project Structure

```
NeuralChat/
├── app.py                  ← Flask backend + BlenderBot AI logic
├── requirements.txt        ← Python dependencies
├── setup.ps1               ← One-click Windows setup script
├── .gitignore              ← Git ignore rules
├── README.md               ← This file
├── templates/
│   └── index.html          ← Main chat UI (Jinja2 template)
└── static/
    ├── css/
    │   └── style.css       ← Dark glassmorphism styles
    └── js/
        └── script.js       ← Frontend logic + typewriter effect
```

---

## ⚡ Quick Start

### Prerequisites
- Python 3.9+
- ~500 MB disk space (model download on first run)
- Internet connection (first run only — model is cached after that)

---

### Option A — One-Click Setup (Windows)

```powershell
# Run in PowerShell from the project folder:
powershell -ExecutionPolicy Bypass -File setup.ps1
```

Then start the server:
```powershell
.\venv\Scripts\activate
python app.py
```

---

### Option B — Manual Setup

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/NeuralChat.git
cd NeuralChat

# 2. Create virtual environment
python -m venv venv

# 3. Activate (Windows)
.\venv\Scripts\activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Run the server
python app.py
```

### 6. Open in browser
```
http://127.0.0.1:5000
```

> **First launch**: Downloads BlenderBot-400M (~400 MB) from Hugging Face.  
> **Subsequent launches**: Uses local cache — no internet needed.  
> Chrome opens automatically when the server starts.

---

## 🎭 AI Personality Modes

Switch modes anytime from the sidebar — no restart needed.

| Mode | Icon | Style |
|---|---|---|
| Friendly Assistant | 😊 | Warm, casual, supportive |
| Professional | 💼 | Formal, precise, business |
| Teacher Mode | 📚 | Educational, step-by-step |
| Coding Helper | 💻 | Technical, code-focused |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Main chat UI |
| `POST` | `/chat` | Send message, get AI response |
| `GET` | `/history` | Get current session history |
| `POST` | `/clear` | Clear conversation context |
| `GET` | `/health` | Server health check |

### Example `/chat` request

```bash
curl -X POST http://127.0.0.1:5000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What is machine learning?", "personality": "teacher"}'
```

### Response

```json
{
  "response": "Machine learning is a type of artificial intelligence...",
  "timestamp": "10:35 AM",
  "personality": "Teacher Mode",
  "personality_icon": "📚",
  "response_time": 3.82
}
```

---

## 🔧 Configuration

Edit the top of `app.py` to customize behaviour:

```python
MODEL_NAME     = "facebook/blenderbot-400M-distill"  # AI model
MAX_NEW_TOKENS = 40     # Max tokens per response (higher = slower)
MAX_CTX        = 3      # Conversation memory (last N turns)
RATE_LIMIT     = 30     # Max requests per minute per IP
```

---

## 🖥️ System Requirements

| Component | Minimum | Recommended |
|---|---|---|
| Python | 3.9+ | 3.11+ |
| RAM | 2 GB | 4 GB+ |
| Disk | 600 MB | 1 GB |
| GPU | Not required | CUDA-compatible (faster) |
| OS | Windows / Linux / macOS | Any |

---

## ⚡ Performance

| Metric | Value |
|---|---|
| Model size | ~400 MB (cached locally) |
| Avg response time (warmed) | **3–5 seconds** on CPU |
| First message (after warmup) | ~5 seconds |
| Max tokens per reply | 40 |
| Context memory | Last 3 exchanges |

---

## 🚀 Future Improvements

- [ ] Streaming word-by-word responses (SSE / WebSocket)
- [ ] Voice input (Web Speech API)
- [ ] SQLite persistent chat history
- [ ] Docker containerization
- [ ] GPU acceleration guide
- [ ] Multiple model switching (GPT-2, LLaMA, etc.)

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

```bash
git checkout -b feature/your-feature-name
git commit -m "Add: your feature description"
git push origin feature/your-feature-name
```

---

## 📄 License

MIT License — free for personal and commercial use.

---

<div align="center">

**Built with ❤️ using Hugging Face Transformers, Flask & PyTorch**

⭐ Star this repo if you found it helpful!

</div>
