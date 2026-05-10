# Feedback Filler

A Chrome extension that auto-fills college feedback forms and Google Forms using Gemini AI.

## Features
- Detects questions on Google Forms and college portals automatically
- Generates human-looking answers with natural rating variance
- Preview and edit all answers before filling
- Supports radio buttons, linear scales, dropdowns, and text fields
- Free via Gemini 1.5 Flash API

## Setup

### 1. Get a free Gemini API key
Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) and create a key. Gemini 1.5 Flash is free with no credit card needed.

### 2. Load the extension in Chrome
1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked**
4. Select the `feedback-filler` folder
5. The extension icon will appear in your toolbar

### 3. Add your API key
1. Click the extension icon → ⚙ Settings
2. Paste your Gemini API key
3. Choose tone (Positive / Neutral) and save

## Usage

1. Open any feedback form (Google Forms or college portal)
2. Click the extension icon
3. Click **Generate answers**
4. Review the generated answers — edit any text fields if needed
5. Click **Fill form →**
6. Submit as normal

## Customizing for your college portal

Open `content/detectors/collegePortal.js` and update `PORTAL_CONFIG` with your portal's CSS selectors.

To find the right selectors:
1. Open your college feedback form
2. Right-click a question block → **Inspect**
3. Find what element wraps each question (e.g. `div.question`, `fieldset`, `tr`)
4. Update `questionContainer` in the config

Also add your college portal domain to `isCollegePortal()` in the same file.

## Project Structure

```
feedback-filler/
├── manifest.json
├── background/
│   └── service-worker.js     # Orchestrates Gemini API calls
├── content/
│   ├── index.js              # Entry point, message handling
│   ├── normalizer.js         # Unified question schema
│   ├── filler.js             # DOM filling logic
│   ├── overlay.css           # Green highlight on filled fields
│   └── detectors/
│       ├── googleForms.js    # Google Forms DOM parser
│       └── collegePortal.js  # College portal DOM parser
├── popup/
│   ├── popup.html
│   └── popup.js              # Preview UI state machine
├── options/
│   └── options.html          # Settings page
└── utils/
    ├── gemini.js             # Gemini API wrapper
    └── storage.js            # chrome.storage helpers
```

## Tech Stack
- Vanilla JS (no framework, no build step)
- Chrome Extension Manifest V3
- Gemini 1.5 Flash API (free tier)
