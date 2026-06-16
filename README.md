# BigQuery Release Notes Dashboard

A modern, responsive web application built with Python Flask and vanilla HTML, CSS, and JavaScript. It parses the Google Cloud BigQuery Release Notes RSS/Atom feed and renders them in a sleek, glassmorphic dark-theme dashboard. Users can browse updates, search through them in real time, and share any selected release directly on X (Twitter).

## 🚀 Features

*   **Real-time RSS Fetching:** Retrieves the official Google Cloud BigQuery release notes feed dynamically.
*   **In-Memory Caching:** Automatically caches feed results for 5 minutes to reduce unnecessary external HTTP requests and load times.
*   **Refresh Mechanism:** Manual refresh button with a rotating sync animation to force-bypass the cache and fetch live updates.
*   **Sleek Dark Theme UI:** Built using a custom-designed HSL color palette, blurred background gradient spheres, glassmorphism panels, and elegant transitions.
*   **Fuzzy Keyword Filtering:** Instant client-side search to filter updates by title or contents (e.g. "pricing", "UDF", "GA").
*   **Custom X (Twitter) Sharing Modal:** Allows selecting any update card, customizing the draft tweet text, enforcing the 280-character limit with color-coded warnings, and launching the X Web Intent to post.

---

## 🛠️ Project Structure

```text
agy-cli-projects/
├── app.py                  # Flask server containing API parser and routing
├── requirements.txt        # Python dependencies (Flask, requests, feedparser)
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Semantic HTML5 base layout
└── static/
    ├── css/
    │   └── style.css       # Custom styling, animations, and variables
    └── js/
        └── main.js         # Client-side data rendering, search, and modal controller
```

---

## 📦 Installation and Running

### 1. Prerequisites
Ensure you have Python 3.10+ installed on your machine.

### 2. Set Up Virtual Environment
Create a virtual environment to keep your packages isolated:
```bash
# Create the virtual environment
python -m venv venv

# Activate on Windows (Command Prompt)
venv\Scripts\activate

# Activate on Windows (PowerShell)
.\venv\Scripts\Activate.ps1

# Activate on macOS/Linux
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Start the Application
Run the Flask server:
```bash
python app.py
```

Open your browser and navigate to **`http://127.0.0.1:5000`** to view the application.

---

## 🔒 Security & Performance Features

*   **XSS Protection:** Vanilla JS helper functions parse and sanitize XML-rendered HTML content, stripping out any potentially malicious elements (e.g., `<script>`, `<iframe>`) and inline event handlers (`onload`, `onclick`).
*   **Offline Fallback:** If the external feed is unreachable, the backend falls back to serving cached stale data instead of crashing.
*   **Responsive Layout:** Adapts flawlessly across mobile, tablet, and desktop viewports.
