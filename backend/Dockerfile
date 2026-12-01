# SufgaVote API image for Google Cloud Run
FROM node:20-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src

# Cloud Run sets PORT (8080); the server reads it via config.port
ENV PORT=8080
EXPOSE 8080

USER node
CMD ["node", "src/server.js"]
