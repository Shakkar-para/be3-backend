# Dockerfile for SafarSathi Backend Service (BE-3 Deployment)
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --only=production

# Copy application source code
COPY . .

# Expose HTTP & WebSocket port
EXPOSE 3000

# Environment variables default
ENV PORT=3000
ENV NODE_ENV=production

# Start application
CMD ["npm", "start"]
