# Node.js Production Runtime - Optimized for Memory
FROM node:20-alpine AS runtime

# Install Tesseract OCR dependencies
RUN apk add --no-cache \
    tesseract-ocr \
    tesseract-ocr-data-eng \
    libjpeg-turbo \
    libpng \
    giflib \
    libwebp \
    zlib

WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy application code
COPY src/ ./src/

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Set memory limits for Node.js (OCR is memory-intensive)
ENV NODE_OPTIONS="--max-old-space-size=384"

# Create uploads directory and set permissions
RUN mkdir -p /app/uploads && chown -R nodejs:nodejs /app

# Change ownership and switch to non-root user
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 3002

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3002/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
CMD ["node", "src/index.js"]
