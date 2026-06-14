import express from 'express';
import cors from 'cors';
import multer from 'multer';
import Tesseract from 'tesseract.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import morgan from 'morgan';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3002;
const NODE_ENV = process.env.NODE_ENV || 'production';

// ============================================
// SECURITY MIDDLEWARE
// ============================================

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"]
    }
  },
  hsts: { maxAge: 31536000, includeSubDomains: true }
}));

// CORS with whitelist
const allowedOrigins = process.env.CORS_WHITELIST 
  ? process.env.CORS_WHITELIST.split(',') 
  : ['http://localhost:3000', 'http://localhost:5173'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.indexOf(origin) !== -1 || origin.includes('localhost')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50, // OCR is expensive, limit requests
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many OCR requests' }
});

app.use('/api/', limiter);

// Compression optimized for image responses
app.use(compression({
  level: 6,
  threshold: 1024,
  memLevel: 6
}));

// Logging
if (NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    skip: (req, res) => res.statusCode < 400
  }));
}

// Middleware
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: true, limit: '256kb' }));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|bmp|webp|tiff/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files are allowed'));
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'liafon-ocr',
    timestamp: new Date().toISOString()
  });
});

// OCR endpoint
app.post('/extract', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    const imagePath = req.file.path;
    const lang = req.body.lang || 'eng';
    const oem = parseInt(req.body.oem) || 3; // OCR Engine Mode
    const psm = parseInt(req.body.psm) || 3; // Page Segmentation Mode

    console.log(`Processing OCR for ${imagePath} with language: ${lang}`);

    const { data: { text, confidence, hocr, pdf } } = await Tesseract.recognize(
      imagePath,
      lang,
      {
        logger: m => {
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
          }
        },
        tessedit_char_whitelist: '', // Allow all characters
        tessedit_pageseg_mode: psm.toString(),
        oem: oem.toString()
      }
    );

    // Clean up uploaded file
    fs.unlink(imagePath, (err) => {
      if (err) console.error('Error cleaning up file:', err);
    });

    res.json({
      success: true,
      text: text.trim(),
      confidence: Math.round(confidence * 100) / 100,
      language: lang,
      metadata: {
        imageSize: req.file.size,
        mimetype: req.file.mimetype,
        originalName: req.file.originalname
      }
    });

  } catch (error) {
    console.error('OCR error:', error);
    
    // Clean up file on error
    if (req.file && req.file.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error cleaning up file:', err);
      });
    }
    
    res.status(500).json({ 
      error: 'OCR processing failed', 
      message: error.message 
    });
  }
});

// Batch OCR endpoint for multiple images
app.post('/extract-batch', upload.array('images', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No image files uploaded' });
    }

    const lang = req.body.lang || 'eng';
    const results = [];
    let totalConfidence = 0;

    for (const file of req.files) {
      try {
        const { data: { text, confidence } } = await Tesseract.recognize(
          file.path,
          lang
        );

        results.push({
          filename: file.originalname,
          text: text.trim(),
          confidence: Math.round(confidence * 100) / 100
        });

        totalConfidence += confidence;

        // Clean up file
        fs.unlink(file.path, (err) => {
          if (err) console.error('Error cleaning up file:', err);
        });

      } catch (error) {
        results.push({
          filename: file.originalname,
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      count: results.length,
      averageConfidence: Math.round((totalConfidence / results.length) * 100) / 100,
      results
    });

  } catch (error) {
    console.error('Batch OCR error:', error);
    
    // Clean up all files on error
    if (req.files) {
      req.files.forEach(file => {
        fs.unlink(file.path, (err) => {
          if (err) console.error('Error cleaning up file:', err);
        });
      });
    }
    
    res.status(500).json({ 
      error: 'Batch OCR processing failed', 
      message: error.message 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('OCR service error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Graceful shutdown
let server;

const gracefulShutdown = (signal) => {
  console.log(`Received ${signal}. Starting graceful shutdown...`);
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

server = app.listen(PORT, () => {
  console.log(`📷 Liafon OCR Service running on port ${PORT}`);
  console.log(`   Extract: POST /extract`);
  console.log(`   Batch Extract: POST /extract-batch`);
  console.log(`   Health: GET /health`);
});
