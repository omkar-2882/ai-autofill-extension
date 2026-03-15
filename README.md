# AI Autofill Chrome Extension

An AI-powered Chrome extension that automatically detects and fills web form fields using a combination of rule-based logic and generative AI.

The extension analyzes form fields on web pages and autofills them using stored user profile data. When a field cannot be identified using predefined rules, it falls back to Gemini AI to understand the field semantics and fill the correct information.

---

## Features

* Automatic form field detection

* Rule-based autofill for common fields

* AI-powered field understanding using Gemini

* Per-site learning memory for faster future autofill

* User profile storage for personal data

* Multiple user profiles support (Work / Personal / Custom)

* Bring-your-own Gemini API key (stored locally)

---

## How It Works

1. The extension scans the webpage for input fields.
2. A rule engine tries to match fields such as:

   * first name
   * last name
   * email
   * phone
3. If a rule match is found, the field is filled immediately.
4. If the rule engine fails, the extension calls Gemini AI to classify the field.
5. The classification is cached in site memory for future use.
6. The next time the same site appears, autofill happens instantly without AI calls.

---

## Architecture

```
User opens form
        ↓
Content script scans DOM
        ↓
Rule engine attempts autofill
        ↓
If rule fails → Gemini AI classification
        ↓
Store mapping in site memory
        ↓
Future visits use cached mapping
```
---

## Tech Stack

React  
TypeScript  
Vite  
Chrome Extensions API (Manifest V3)  
Gemini API (Google Generative AI)

---

## Installation

Clone the repository

git clone https://github.com/ai-autofill-extension.git

Install dependencies

npm install

Build the extension

npm run build

Load extension in Chrome

1. Open Chrome
2. Go to chrome://extensions
3. Enable **Developer Mode**
4. Click **Load Unpacked**
5. Select the `dist` folder

---

## Setup Gemini API Key

This extension uses a **Bring Your Own API Key** model.

1. Go to Google AI Studio
2. Generate a Gemini API key
3. Open the extension popup
4. Enter your API key

The key is stored locally in the browser using `chrome.storage.local`.

---

## Future Improvements

* Resume parsing for autofill  
* Smart learning from user corrections  
* Advanced field context detection  

---

## Use Cases

* Job applications
* Registration forms
* Checkout forms
* Profile forms

