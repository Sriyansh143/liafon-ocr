import express from 'express';
import multer from 'multer';
import cors from 'cors';
import Tesseract from 'tesseract.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({ 
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|bmp|tiff|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext || mime) return cb(null, true);
    cb(new Error('Invalid image format'));
  }
});

// Ensure uploads directory exists
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// Routes
app.post('/api/v1/extract', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

    const { data } = await Tesseract.recognize(req.file.path, process.env.DEFAULT_LANG || 'eng', {
      logger: m => console.log(m)
    });

    fs.unlinkSync(req.file.path);
    
    res.json({ 
      text: data.text, 
      confidence: data.confidence,
      language: data.language,
      words: data.words.map(w => ({ text: w.text, confidence: w.confidence }))
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'OCR failed', details: err.message });
  }
});

app.post('/api/v1/extract-batch', upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: 'No images uploaded' });

    const results = await Promise.all(req.files.map(async file => {
      try {
        const { data } = await Tesseract.recognize(file.path, process.env.DEFAULT_LANG || 'eng');
        fs.unlinkSync(file.path);
        return { filename: file.originalname, text: data.text, confidence: data.confidence };
      } catch (err) {
        return { filename: file.originalname, error: err.message };
      }
    }));

    res.json({ results, count: results.length });
  } catch (err) {
    req.files?.forEach(f => { if (fs.existsSync(f.path)) fs.unlinkSync(f.path); });
    res.status(500).json({ error: 'Batch OCR failed', details: err.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'liafon-ocr', version: '1.0.0' });
});

app.listen(PORT, () => {
  console.log(`👁️  Liafon OCR running on port ${PORT}`);
});
