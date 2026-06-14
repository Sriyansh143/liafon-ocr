# Liafon OCR Service

Optical Character Recognition (OCR) service using Tesseract.js for extracting text from images.

## Features

- **Single Image OCR**: Extract text from a single image
- **Batch OCR**: Process multiple images in one request
- **Multi-language Support**: 100+ languages supported
- **Confidence Scoring**: Get accuracy metrics for extracted text
- **Multiple Formats**: Supports JPEG, PNG, GIF, BMP, WebP, TIFF
- **Zero API Costs**: Runs entirely on your infrastructure

## Installation

```bash
npm install
```

## Configuration

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

## Usage

### Start the service
```bash
npm run dev
```

### API Endpoints

#### Health Check
```bash
GET /health
```

#### Single Image OCR
```bash
POST /extract
Content-Type: multipart/form-data

Form data:
- image: [image file]
- lang: eng (optional, default: eng)
- oem: 3 (optional, OCR Engine Mode)
- psm: 3 (optional, Page Segmentation Mode)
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
