# 🎙️ Voice Hub — Web-Based Audio Processing & Voice Command Platform

Voice Hub is a full-stack interactive web application that provides a unified dashboard for voice-driven actions, speech transcription, and persistent audio log management. Built with a lightweight Node.js/Express backend and an optimized SQLite database, it serves as a central hub for hands-free web controls and real-time speech processing.

---

## 🌟 Key Features

* **Real-Time Speech Processing:** Leverages the Web Speech API to capture, transcribe, and execute voice commands with low latency.
* **Persistent Audio & Logs Engine:** Relational SQLite storage tracking user voice inputs, parsed intents, and command execution timestamps.
* **Dynamic Web Dashboard:** Clean, dark-mode user interface providing visual feedback for microphone states (listening, processing, idle).
* **Modular Command Router:** Extensible backend and client architecture allowing easy registration of custom voice shortcuts and actions.

---

## 🛠️ Tech Stack

* **Backend:** Node.js, Express.js
* **Database:** SQLite (`sqlite3`) with structured schemas
* **Frontend:** Modern JavaScript (ES6+), Web Speech API, HTML5, CSS3
* **Version Control:** Git, GitHub

---

## 📂 Project Structure

```text
voice-hub/
├── database.js       # SQLite connection, pragmas, and schema initialization
├── server.js         # Express server, REST endpoints, and intent routers
├── package.json      # Dependencies and scripts
└── public/
    ├── index.html    # Core dashboard interface
    ├── app.js        # Speech Recognition logic and API calls
    └── style.css     # Modern responsive styling
