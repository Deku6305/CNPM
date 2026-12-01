# Build context = thư mục gốc repo, để dùng chung backend/src/gemini.js
FROM node:22-alpine
WORKDIR /app
COPY narration-service/package.json ./
RUN npm install --omit=dev
COPY narration-service/src ./src
COPY backend/src/gemini.js ./src/gemini.js
ENV NODE_ENV=production
EXPOSE 3003
CMD ["node", "src/index.js"]
