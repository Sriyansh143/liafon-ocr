# 📷 Liafon OCR Service

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tesseract](https://img.shields.io/badge/Tesseract-OCR-orange)](https://github.com/tesseract-ocr/tesseract)
[![Memory](https://img.shields.io/badge/Memory%20Limit-384MB-green)]()

**100% free & open-source** Optical Character Recognition service using Tesseract. All image processing happens server-side to keep mobile clients lightweight and battery-efficient.

> ⚠️ **Governed by the [Project Constitution](../liafon-cloud/PROJECT_CONSTITUTION.md)**. Adheres to FOSS-only mandate and thin-client architecture.

## 🎯 Purpose

Provides text extraction from images while maintaining:
- **Zero API costs** - No Google Vision or AWS Textract fees
- **Privacy first** - Images never leave your servers
- **Mobile efficiency** - Heavy image processing on server, small JSON responses
- **Memory safety** - Strict 384MB container limit with graceful degradation

## 🏗️ Architecture Role

- **Port:** 3002
- **Memory Limit:** 384MB (includes Tesseract engine)
- **Function:** Image preprocessing, OCR, text extraction
- **Dependencies:** Tesseract.js, Sharp (image processing)

## 🚀 Quick Start

### Installation

```bash
npm install
cp .env.example .env
npm run dev
```

### Docker Deployment (Recommended)

```bash
# From root directory
docker-compose up ocr
```

> 🐳 **Docker includes Tesseract dependencies** - No manual installation needed!

## 📡 API Endpoints

| Endpoint | Method | Description | Memory Impact |
| :--- | :--- | :--- | :--- |
| `/health` | GET | Service health check | Minimal |
| `/extract` | POST | **Single image OCR** | Medium |
| `/batch` | POST | **Batch OCR** (multiple images) | High |
| `/languages` | GET | List supported languages | Low |

## 💡 Usage Examples

### Single Image OCR

```bash
curl -X POST http://localhost:3002/extract \
  -F "image=@document.jpg" \
  -F "lang=eng" \
  -F "psm=3"
```

**Response:**
```json
{
  "success": true,
  "text": "Extracted text content...",
  "confidence": 94.5,
  "language": "eng",
  "processingTime": "1.2s"
}
```

### Batch OCR

```bash
curl -X POST http://localhost:3002/batch \
  -F "images=@page1.jpg" \
  -F "images=@page2.jpg" \
  -F "lang=eng"
```

### Multi-language Support

```bash
# English + Spanish
curl -X POST http://localhost:3002/extract \
  -F "image=@mixed.jpg" \
  -F "lang=eng+spa"
```

## 🔒 Security & Performance

- **File Size Limit:** 10MB max per image
- **Format Validation:** JPEG, PNG, GIF, BMP, WebP, TIFF only
- **Rate Limiting:** 50 requests/15min per IP
- **CORS:** Whitelist-only origins
- **Graceful Shutdown:** Completes current OCR before exit
- **Memory Limit:** `NODE_OPTIONS="--max-old-space-size=384"`

## 📊 Supported Languages

100+ languages including:
- `eng` - English (default)
- `spa` - Spanish
- `fra` - French
- `deu` - German
- `chi_sim` - Chinese Simplified
- `jpn` - Japanese
- `hin` - Hindi
- `ara` - Arabic

Full list: `GET /languages`

## ⚙️ Configuration Options

| Parameter | Values | Description |
| :--- | :--- | :--- |
| `lang` | ISO code | Language(s) for OCR |
| `oem` | 1, 3 | OCR Engine Mode (3=default) |
| `psm` | 0-14 | Page Segmentation Mode (3=auto) |

**Recommended PSM values:**
- `3` - Fully automatic page segmentation (default)
- `6` - Uniform block of text
- `7` - Single text line
- `10` - Single character

## 🐳 Docker Configuration

Multi-stage build with Tesseract pre-installed:

```dockerfile
FROM node:18-alpine
RUN apk add --no-cache tesseract-ocr tesseract-ocr-data-eng
ENV NODE_OPTIONS="--max-old-space-size=384"
```

## 🤝 Contributing

Follow the **[Project Constitution](../liafon-cloud/PROJECT_CONSTITUTION.md)**:
1. No paid OCR APIs (Google Vision, AWS Textract, etc.)
2. Maintain 384MB memory limit
3. Support batch processing efficiently
4. Validate file types and sizes strictly

## 📄 License

MIT License - Free for commercial and personal use

---
*Powered by Tesseract OCR • 100% Open Source • Server-Side Processing*
```

Example with curl:
```bash
curl -X POST http://localhost:3002/extract \
  -F "image=@document.png" \
  -F "lang=eng"
```

Response:
```json
{
  "success": true,
  "text": "Extracted text here",
  "confidence": 95.67,
  "language": "eng",
  "metadata": {
    "imageSize": 245678,
    "mimetype": "image/png",
    "originalName": "document.png"
  }
}
```

#### Batch OCR (up to 10 images)
```bash
POST /extract-batch
Content-Type: multipart/form-data

Form data:
- images: [image file 1]
- images: [image file 2]
- ...
- lang: eng (optional)
```

Example with curl:
```bash
curl -X POST http://localhost:3002/extract-batch \
  -F "images=@page1.png" \
  -F "images=@page2.png" \
  -F "lang=eng"
```

Response:
```json
{
  "success": true,
  "count": 2,
  "averageConfidence": 94.5,
  "results": [
    {
      "filename": "page1.png",
      "text": "Text from page 1",
      "confidence": 95.2
    },
    {
      "filename": "page2.png",
      "text": "Text from page 2",
      "confidence": 93.8
    }
  ]
}
```

## Supported Languages

Tesseract.js supports 100+ languages. Common ones:

| Code | Language | Code | Language |
|------|----------|------|----------|
| `eng` | English | `spa` | Spanish |
| `fra` | French | `deu` | German |
| `ita` | Italian | `por` | Portuguese |
| `rus` | Russian | `chi_sim` | Chinese (Simplified) |
| `chi_tra` | Chinese (Traditional) | `jpn` | Japanese |
| `kor` | Korean | `ara` | Arabic |
| `hin` | Hindi | `ben` | Bengali |

Use multiple languages: `lang=eng+spa+fra`

## OCR Engine Modes (OEM)

- `0`: Original Tesseract only
- `1`: Neural nets LSTM only
- `2`: Tesseract + LSTM
- `3`: Default (best overall)

## Page Segmentation Modes (PSM)

- `0`: Orientation and script detection only
- `1`: Automatic page segmentation with OSD
- `3`: Fully automatic page segmentation (default)
- `6`: Assume a single uniform block of text
- `7`: Treat the image as a single text line
- `8`: Treat the image as a single word
- `10`: Treat the image as a single character

## Performance Tips

1. **Image Quality**: Higher resolution images yield better results
2. **Preprocessing**: Consider preprocessing images (deskew, denoise) before OCR
3. **Language Selection**: Specify the correct language(s) for better accuracy
4. **Batch Processing**: Use batch endpoint for multiple pages to reduce overhead

## License

MIT
