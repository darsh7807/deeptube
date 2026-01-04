# DeepTube Researcher 🚀

DeepTube Researcher is a high-performance browser extension that transforms any YouTube video into a scholarly technical deep-dive or a concise, readable article. Powered by **Groq Llama-3**, it offers lightning-fast inference for instant summaries.

## 🌟 Key Features

- **Direct YouTube Integration**: Adds a **✨ Summary** button directly to YouTube home page thumbnails, search results, and recommendations.
- **Deep Research Mode**: Automatically identifies complex technical topics within a video and performs independent research to expand on them.
- **Reader Mode Modal**: Displays results in a beautiful, distraction-free "Medium-style" reading interface without leaving YouTube.
- **Private & Open Source**: No tracking. Your API keys are stored locally in your browser's secure storage.
- **Lightning Fast**: Built using Groq's high-speed LPU™ inference engine.

## 📁 Project Structure

```text
deeptube/
├── extension/          # The ready-to-load Chrome Extension
│   ├── manifest.json   # Extension metadata
│   ├── background.js   # Service worker
│   ├── content.js      # Injection logic
│   └── icons/          # Brand assets
├── src/                # Developer reference source (React/TS)
└── README.md           # This guide
```

## 🛠️ How to Use

### 1. Installation
1. Download or clone this repository to your local machine.
2. Open Google Chrome and go to `chrome://extensions/`.
3. Flip the **Developer mode** switch (top-right corner).
4. Click **Load unpacked**.
5. Select the **`extension/`** folder within this repository.

### 2. Configuration (BYOK)
DeepTube follows a "Bring Your Own Key" (BYOK) model to ensure it remains free and private for you.
1. Get a free API Key from the [Groq Console](https://console.groq.com/).
2. Click the **DeepTube icon** in your browser's toolbar.
3. Paste your Groq API Key and click **Save**.

### 3. Summarizing Videos
- **From the Home Page**: Simply hover over or look next to a video title on the YouTube home page and click the **✨ Summary** button.
- **From a Video Page**: Click the DeepTube extension icon while watching a video and choose between **Quick** (Fast Summary) or **Deep Dive** (Expanded Research).

## 🏗️ Technical Architecture

- **Engine**: Groq API (Llama-3.3-70b-versatile).
- **Frontend**: Vanilla JavaScript with a reactive rendering pattern.
- **In-Page Injection**: Class-based DOM injection with `MutationObserver` for SPA support.
- **Markdown**: Professional rendering using `Marked.js`.
- **Styling**: Modern CSS System using CSS Variables and Merriweather/Inter typography.

## 🤝 Contributing

This is an open-source project! If you'd like to improve the injection logic, add new research providers, or polish the UI:
1. Fork the repo.
2. Create your feature branch.
3. Submit a Pull Request.

---
*Built for researchers, engineers, and life-long learners.*
