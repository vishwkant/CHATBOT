/**
 * NeuralChat — Frontend JavaScript
 * Handles: API calls, chat rendering, typewriter animation, sidebar,
 *          personality switching, export, toasts, auto-resize
 */

"use strict";

// ─── DOM References ───────────────────────────────────────────
const userInput       = document.getElementById("userInput");
const sendBtn         = document.getElementById("sendBtn");
const messagesContainer = document.getElementById("messagesContainer");
const welcomeScreen   = document.getElementById("welcomeScreen");
const typingWrapper   = document.getElementById("typingWrapper");
const chatWindow      = document.getElementById("chatWindow");
const charCounter     = document.getElementById("charCounter");
const sidebar         = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const menuBtn         = document.getElementById("menuBtn");
const sidebarToggle   = document.getElementById("sidebarToggle");
const mainLayout      = document.getElementById("mainLayout");
const newChatBtn      = document.getElementById("newChatBtn");
const clearChatBtn    = document.getElementById("clearChatBtn");
const exportChatBtn   = document.getElementById("exportChatBtn");
const topbarSubtitle  = document.getElementById("topbarSubtitle");
const responseTimeBadge = document.getElementById("responseTimeBadge");
const responseTimeText  = document.getElementById("responseTimeText");

// ─── State ────────────────────────────────────────────────────
let currentPersonality = "friendly";
let isWaiting          = false;
let messageCount       = 0;

// ─── Configure marked.js (Markdown) ──────────────────────────
marked.setOptions({
  highlight: (code, lang) => {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value;
    }
    return hljs.highlightAuto(code).value;
  },
  breaks: true,
  gfm: true,
});

// ═══════════════════════════════════════════════════════════════
//   SIDEBAR TOGGLE
// ═══════════════════════════════════════════════════════════════
function openSidebar() {
  sidebar.classList.add("open");
  sidebarBackdrop.classList.add("visible");
}
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("visible");
}
menuBtn.addEventListener("click", openSidebar);
sidebarToggle.addEventListener("click", closeSidebar);
sidebarBackdrop.addEventListener("click", closeSidebar);

// ═══════════════════════════════════════════════════════════════
//   PERSONALITY SWITCHING
// ═══════════════════════════════════════════════════════════════
document.querySelectorAll(".personality-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".personality-btn").forEach(b => {
      b.classList.remove("active");
      b.setAttribute("aria-checked", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-checked", "true");
    currentPersonality = btn.dataset.mode;

    const icons = { friendly: "😊", professional: "💼", teacher: "📚", coder: "💻" };
    const names = {
      friendly: "Friendly Assistant",
      professional: "Professional",
      teacher: "Teacher Mode",
      coder: "Coding Helper",
    };
    topbarSubtitle.textContent = `${names[currentPersonality]} · DialoGPT`;
    showToast(`Switched to ${names[currentPersonality]} ${icons[currentPersonality]}`, "info");

    if (window.innerWidth <= 768) closeSidebar();
  });
});

// ═══════════════════════════════════════════════════════════════
//   CHARACTER COUNTER & AUTO-RESIZE TEXTAREA
// ═══════════════════════════════════════════════════════════════
userInput.addEventListener("input", () => {
  const len = userInput.value.length;
  charCounter.textContent = `${len} / 500`;
  charCounter.classList.toggle("near-limit", len > 450);
  sendBtn.disabled = len === 0 || isWaiting;

  // Auto-resize textarea
  userInput.style.height = "auto";
  userInput.style.height = Math.min(userInput.scrollHeight, 150) + "px";
});

// ═══════════════════════════════════════════════════════════════
//   KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════════════════════
userInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) sendMessage();
  }
});

// ═══════════════════════════════════════════════════════════════
//   SEND MESSAGE
// ═══════════════════════════════════════════════════════════════
sendBtn.addEventListener("click", sendMessage);

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text || isWaiting) return;

  // Hide welcome screen on first message
  if (messageCount === 0) {
    welcomeScreen.style.display = "none";
  }
  messageCount++;

  // Append user bubble
  appendMessage("user", text, getCurrentTime(), "You");

  // Reset input
  userInput.value = "";
  userInput.style.height = "auto";
  charCounter.textContent = "0 / 500";
  sendBtn.disabled = true;

  // Show typing indicator
  setWaiting(true);
  scrollToBottom();

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, personality: currentPersonality }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Server error");
    }

    setWaiting(false);

    // Show bot response
    appendMessage(
      "bot",
      data.response,
      data.timestamp,
      `${data.personality_icon} ${data.personality}`,
    );

    // Show response time badge
    responseTimeBadge.style.display = "flex";
    responseTimeText.textContent = `${data.response_time}s`;

    // Save to localStorage
    saveToLocalStorage(text, data.response);

  } catch (err) {
    setWaiting(false);
    appendMessage("bot", `⚠️ Error: ${err.message}`, getCurrentTime(), "🤖 NeuralChat");
    showToast(err.message, "error");
  }

  scrollToBottom();
}

// ═══════════════════════════════════════════════════════════════
//   TYPEWRITER EFFECT — reveals text word-by-word like ChatGPT
// ═══════════════════════════════════════════════════════════════
function typewriterEffect(element, text, onDone) {
  // Render markdown first on the full text, then reveal word-by-word
  const words  = text.split(" ");
  let   idx    = 0;
  element.textContent = "";

  function next() {
    if (idx >= words.length) {
      // All words shown — now render proper markdown
      element.innerHTML = marked.parse(text);
      element.querySelectorAll("pre code").forEach(b => hljs.highlightElement(b));
      if (onDone) onDone();
      return;
    }
    // Append next word as plain text during animation
    element.textContent += (idx === 0 ? "" : " ") + words[idx];
    idx++;
    scrollToBottom();
    // Speed: 28ms between words feels natural (~35 wpm reading pace)
    setTimeout(next, 28);
  }
  next();
}

// ═══════════════════════════════════════════════════════════════
//   APPEND MESSAGE BUBBLE
// ═══════════════════════════════════════════════════════════════
function appendMessage(role, text, timestamp, name) {
  const row = document.createElement("div");
  row.className = `message-row ${role}`;
  row.setAttribute("data-role", role);

  const avatar = document.createElement("div");
  avatar.className = "msg-avatar";
  avatar.textContent = role === "user" ? "🧑" : "🤖";
  avatar.setAttribute("aria-hidden", "true");

  const content = document.createElement("div");
  content.className = "msg-content";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";

  const meta = document.createElement("div");
  meta.className = "msg-meta";

  const nameSpan = document.createElement("span");
  nameSpan.className = "msg-name";
  nameSpan.textContent = name;

  const timeSpan = document.createElement("span");
  timeSpan.className = "msg-time";
  timeSpan.textContent = timestamp;

  if (role === "bot") {
    // Typewriter reveal for bot messages
    typewriterEffect(bubble, text, () => {
      // After animation, enable copy button
      copyBtn.style.display = "flex";
    });

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn";
    copyBtn.style.display = "none";   // hidden until typewriter finishes
    copyBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy`;
    copyBtn.title = "Copy response";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(text).then(() => {
        copyBtn.innerHTML = `✅ Copied!`;
        setTimeout(() => {
          copyBtn.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy`;
        }, 2000);
      });
    });
    meta.appendChild(nameSpan);
    meta.appendChild(timeSpan);
    meta.appendChild(copyBtn);
  } else {
    bubble.textContent = text;
    meta.appendChild(nameSpan);
    meta.appendChild(timeSpan);
  }

  content.appendChild(bubble);
  content.appendChild(meta);
  row.appendChild(avatar);
  row.appendChild(content);
  messagesContainer.appendChild(row);
}

// ═══════════════════════════════════════════════════════════════
//   WAITING / TYPING STATE
// ═══════════════════════════════════════════════════════════════
function setWaiting(state) {
  isWaiting = state;
  typingWrapper.style.display = state ? "block" : "none";
  sendBtn.disabled = state;
  userInput.disabled = state;
  if (!state) userInput.focus();
}

// ═══════════════════════════════════════════════════════════════
//   SCROLL TO BOTTOM
// ═══════════════════════════════════════════════════════════════
function scrollToBottom() {
  setTimeout(() => {
    chatWindow.scrollTo({ top: chatWindow.scrollHeight, behavior: "smooth" });
  }, 50);
}

// ═══════════════════════════════════════════════════════════════
//   CLEAR CHAT
// ═══════════════════════════════════════════════════════════════
async function clearChat() {
  try {
    await fetch("/clear", { method: "POST" });
    messagesContainer.innerHTML = "";
    welcomeScreen.style.display = "flex";
    messageCount = 0;
    responseTimeBadge.style.display = "none";
    localStorage.removeItem("neuralchat_history");
    showToast("Chat cleared", "success");
  } catch {
    showToast("Failed to clear chat", "error");
  }
}
clearChatBtn.addEventListener("click", clearChat);
newChatBtn.addEventListener("click", () => { clearChat(); if (window.innerWidth <= 768) closeSidebar(); });

// ═══════════════════════════════════════════════════════════════
//   SUGGESTION CARDS
// ═══════════════════════════════════════════════════════════════
document.querySelectorAll(".suggestion-card").forEach(card => {
  card.addEventListener("click", () => {
    userInput.value = card.dataset.text;
    userInput.dispatchEvent(new Event("input"));
    userInput.focus();
    sendMessage();
  });
});

// ═══════════════════════════════════════════════════════════════
//   EXPORT CHAT
// ═══════════════════════════════════════════════════════════════
exportChatBtn.addEventListener("click", () => {
  const rows = messagesContainer.querySelectorAll(".message-row");
  if (!rows.length) { showToast("No messages to export", "info"); return; }

  let text = `NeuralChat Export — ${new Date().toLocaleString()}\n${"=".repeat(50)}\n\n`;
  rows.forEach(row => {
    const role   = row.dataset.role === "user" ? "You" : "NeuralChat";
    const bubble = row.querySelector(".msg-bubble");
    const time   = row.querySelector(".msg-time")?.textContent || "";
    text += `[${time}] ${role}:\n${bubble.innerText.trim()}\n\n`;
  });

  const blob = new Blob([text], { type: "text/plain" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url;
  a.download = `neuralchat_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Chat exported!", "success");
});

// ═══════════════════════════════════════════════════════════════
//   LOCAL STORAGE — save recent messages
// ═══════════════════════════════════════════════════════════════
function saveToLocalStorage(userMsg, botMsg) {
  try {
    const history = JSON.parse(localStorage.getItem("neuralchat_history") || "[]");
    history.push({ user: userMsg, bot: botMsg, ts: Date.now() });
    if (history.length > 50) history.shift(); // Keep last 50
    localStorage.setItem("neuralchat_history", JSON.stringify(history));
  } catch { /* ignore */ }
}

// ═══════════════════════════════════════════════════════════════
//   TOAST NOTIFICATION
// ═══════════════════════════════════════════════════════════════
const toastContainer = document.getElementById("toastContainer");

function showToast(message, type = "info", duration = 3000) {
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${message}</span>`;
  toast.addEventListener("click", () => removeToast(toast));
  toastContainer.appendChild(toast);
  setTimeout(() => removeToast(toast), duration);
}

function removeToast(toast) {
  toast.classList.add("hide");
  setTimeout(() => toast.remove(), 300);
}

// ═══════════════════════════════════════════════════════════════
//   UTILITY: Current time string
// ═══════════════════════════════════════════════════════════════
function getCurrentTime() {
  return new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

// ─── Focus input on load ──────────────────────────────────────
userInput.focus();
