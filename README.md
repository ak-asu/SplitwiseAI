# SplitwiseAI

A React Native mobile app that reads a restaurant bill photo and splits the total among named people — powered by Google Gemini 1.5 Flash multimodal vision.

![React Native](https://img.shields.io/badge/React_Native-0.74-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-51-000020?logo=expo&logoColor=white)

---

## Screenshots

<table>
  <tr>
    <td align="center"><b>Empty state</b></td>
    <td align="center"><b>Description entered</b></td>
    <td align="center"><b>Bill + split results</b></td>
  </tr>
  <tr>
    <td><img src="screenshots/01-initial.png" width="220" alt="Initial empty state"/></td>
    <td><img src="screenshots/02-description.png" width="220" alt="Description entered"/></td>
    <td><img src="screenshots/04-top-with-image.png" width="220" alt="Receipt image and split results"/></td>
  </tr>
</table>

**Desktop / web view**

![Desktop results view](screenshots/05-desktop-results.png)

---

## Overview

SplitwiseAI lets a group of diners photograph their bill, describe how it should be split in plain text, and instantly receive a per-person breakdown — no manual math, no re-typing numbers. It targets anyone who splits restaurant bills and wants a single-step workflow from photo to result.

The core differentiator is the end-to-end multimodal pipeline: the bill image and the split description are sent together to Gemini 1.5 Flash, which returns a structured JSON object with each person's share directly — no intermediate OCR step or separate parsing layer.

---

## Highlights

- **Multimodal AI bill parsing** — sends both the bill image and a plain-English split description to Gemini 1.5 Flash in one request; the model reads the total and calculates each share without a separate OCR pass.
- **Enforced structured output** — uses `response_mime_type: "application/json"` in the Gemini API request to guarantee a machine-parseable JSON response, removing the need for fragile regex or post-processing.
- **Client-side image preprocessing** — resizes the picked image to 800 px wide and compresses it to 70% JPEG quality before encoding to base64, keeping API payload size manageable on mobile.
- **Natural-language split descriptions** — users describe splits in free text (e.g., "Alice had the steak, Bob and Carol split the pasta, everyone shares the drinks equally"), letting Gemini handle the allocation logic.
- **Dark-themed, single-screen UX** — the entire workflow — pick, describe, analyze, review — fits in one scrollable screen with no navigation overhead.

---

## Features

**Bill capture**
- Launch the device image library via `expo-image-picker`
- Auto-resize and compress the image before sending (reduces upload size)

**AI analysis**
- Combined image + text prompt sent to Gemini 1.5 Flash
- JSON response includes `total_amount` and a `people` array with individual amounts
- Numbers coerced from strings to floats after parsing

**Results display**
- Total bill amount shown prominently
- Per-person breakdown rendered in a scrollable `FlatList`
- Inline error state if the API call fails

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Mobile framework | React Native 0.74 + Expo 51 | Cross-platform iOS/Android/Web app |
| UI runtime | React 18.2 | Component model and state |
| AI model | Google Gemini 1.5 Flash (REST) | Multimodal bill reading and split calculation |
| HTTP client | axios | Gemini API requests with 60 s timeout |
| Image selection | expo-image-picker | Camera roll access |
| Image processing | expo-image-manipulator | Client-side resize and JPEG compression |
| Language | JavaScript (ES modules) | App and service implementation |

---

## Architecture

```mermaid
flowchart LR
    A[User picks image] --> B["expo-image-manipulator<br/>resize 800px, compress 0.7"]
    B --> C[Convert URI to base64]
    C --> D["Build Gemini request<br/>prompt + description + inline image"]
    D --> E["POST generativelanguage.googleapis.com<br/>gemini-1.5-flash-latest"]
    E --> F["JSON response<br/>total_amount + people array"]
    F --> G["Parse and render<br/>FlatList per-person breakdown"]
```

---

## How It Works

1. **Image selection** — the user taps "Pick an Image", which opens the device image library via `expo-image-picker`. The selected image is immediately resized to 800 px wide and compressed to 0.7 quality JPEG using `expo-image-manipulator`.

2. **Description input** — the user types a plain-text description of who ate what and how the bill should be divided. This can be as simple as "split evenly between Alice, Bob, and Carol" or as detailed as individual item assignments.

3. **Base64 encoding** — the preprocessed image URI is fetched as a blob and read into a base64 string via the FileReader API, producing the `inline_data` payload the Gemini API expects.

4. **Multimodal Gemini call** — `GeminiMultiModalService.js` assembles a request with a structured system prompt, the user's description as the message, and the base64 image as an inline part. `response_mime_type: "application/json"` is set in `generationConfig` so the model returns a guaranteed JSON object.

5. **Response parsing** — the returned JSON is parsed and numeric fields are coerced from strings to floats. If parsing or the API call fails, an error state is set instead.

6. **Results rendering** — `total_amount` is displayed at the top; the `people` array is rendered as a scrollable `FlatList` showing each person's name and the amount they owe.

---

## Setup

**Prerequisites**

- Node.js 18+
- `npx` (bundled with Node.js; no global Expo CLI install required)
- A Google AI Studio API key with Gemini 1.5 Flash access

**Install**

```bash
npm install
npx expo install expo-image-picker expo-image-manipulator axios
```

> `expo-image-picker`, `expo-image-manipulator`, and `axios` are used by the app but are not listed in `package.json` — the second command installs them.

**Configure the API key**

Open `GeminiMultiModalService.js` and replace the placeholder on line 3:

```js
const API_KEY = "<Your-API-Key>";
```

There is no `.env` file or environment variable mechanism in this project; the key is set directly in the source file.

**Run**

```bash
# Start Expo dev server (scan QR with Expo Go, or use a simulator)
npx expo start

# Android emulator
npm run android

# iOS simulator
npm run ios

# Web
npm run web
```

**Lint**

```bash
npm run lint
```

**Test**

```bash
npm test
```

---

## Usage

1. Launch the app on a device or simulator.
2. Tap **Pick an Image** and select a photo of a restaurant bill.
3. In the text box, describe how to split the bill:

   ```
   Alice had the salmon ($24), Bob had the burger ($18),
   Carol had the salad ($14). Split the drinks ($30) evenly.
   ```

4. Tap **Analyze Bill**.
5. The app displays:

   ```
   Total Amount: $86.00

   Bill Split Details:
   Alice     $34.00
   Bob       $28.00
   Carol     $24.00
   ```

---

## Key Decisions

| Decision | Rationale | Tradeoff |
|---|---|---|
| Single multimodal request (image + text together) | Eliminates a separate OCR step; Gemini reads the bill image and applies split logic in one inference call | Harder to debug — errors could come from image reading or calculation |
| `response_mime_type: "application/json"` in `generationConfig` | Forces the model to return valid JSON, removing the need for regex or custom parsing | Limits response flexibility; model may still return unexpected structure if the bill is ambiguous |
| Client-side image resize (800 px, 0.7 JPEG) before base64 encoding | Reduces payload size before the REST call; avoids hitting API input size limits on high-res camera photos | Slight quality reduction; may affect legibility of fine print on bills |
| API key hardcoded in source | Simplest integration for a prototype; no backend required | Key is exposed in the bundle — not suitable for production distribution |
| Single-screen, no navigation | Keeps the user flow linear and frictionless for a single task | Does not scale to multi-bill history or user accounts without a routing layer |

---

## Innovation / Notable Work

The project's core engineering insight is collapsing what most bill-splitting tools do in two or three steps — OCR the receipt, parse line items, apply split rules — into a single Gemini multimodal inference call. The system prompt instructs the model to act as a bill analyst and return a typed JSON schema, and the `response_mime_type` constraint enforces it at the API level rather than in application code.

The image preprocessing pipeline (`pick → resize → compress → base64`) is entirely client-side with no server relay, which keeps the architecture stateless and avoids building a backend just to proxy image data.

The free-text description approach means the split logic is expressed in natural language rather than in UI controls (checkboxes per item, percentage sliders), making the app usable for complex real-world scenarios — unequal shares, group items, host-pays-tip situations — that would require significant UI work to handle explicitly.

---

## About

Built to explore the practical limits of multimodal language models on a concrete everyday task. The specific challenge — replacing a multi-step receipt parsing pipeline with a single structured LLM call — is a useful pattern for any domain where the input is a semi-structured image and the output needs to be machine-readable.
