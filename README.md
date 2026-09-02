# 🚀 LeadMap AI - Multi-Platform B2B Lead Generator & Cold Outreach Engine

LeadMap AI is a modern full-stack SaaS platform designed for high-ticket B2B client acquisition. It enables agencies and software houses to extract **100% verified decision-makers** across **LinkedIn, Google Maps, Upwork, Instagram, and YellowPages**, analyze their technical pain points, and generate personalized cold outreach pitches with 1 click.

---

## ✨ Features

- 💼 **LinkedIn US & UK Client Hunter**: Target real Founders, CEOs, CTOs, and Managing Directors in the United States and United Kingdom.
- 💡 **AI Tech Pain Point Detection**: Automatically diagnoses business tech gaps (e.g., outdated UX, lack of custom booking portals, slow loading speeds, CRM bottlenecks).
- ⚡ **1-Click Cold Outreach Pitch Generator**:
  - **LinkedIn Connection Note (< 300 chars)**: Short, non-spammy, high-converting note.
  - **LinkedIn InMail / DM Pitch**: Value-first audit hook.
  - **Cold Email Template**: Complete subject line, email body, and agency signature.
- 🗺️ **Google Maps Local Business Scraper**: Scrapes local businesses with direct phone numbers, addresses, ratings, and **"No Website ❌"** detection for web design pitches.
- 💾 **Permanent SQLite Database (`leads.db`)**: Saves campaigns and leads permanently across sessions with WAL-mode concurrency.
- 📥 **Export Suite**: 1-click export to **Excel (`.xlsx`)** and **CSV (`.csv`)** with complete contact details.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.11, Flask, SQLite3, Pandas, Requests, OpenPyXL
- **Frontend**: HTML5, Tailwind CSS (Dark Mode), Vanilla JavaScript, Lucide Icons
- **Integrations**: Apify API, OpenStreetMap / Nominatim Live Business Registry

---

## 🚀 Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/BilalFaisaldev/leadmap-ai.git
cd leadmap-ai
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Add your optional Apify API token if you wish to use cloud actor crawlers:
```env
APIFY_TOKEN=your_apify_api_token_here
PORT=5000
```

### 4. Run the Application
```bash
python app.py
```
Or run the 1-click Windows launcher:
```bash
start_dashboard.bat
```

Open **[http://localhost:5000](http://localhost:5000)** in your browser.

---

## 📄 License
MIT License. Created by [Bilal Faisal](https://github.com/BilalFaisaldev).
