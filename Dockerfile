FROM node:22.14-slim AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci
COPY tsconfig.json ./
COPY src/ src/
RUN npm run build && find dist/ -name '*.map' -delete

FROM node:22.14-slim
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist dist/
RUN mkdir -p data
USER node
CMD ["node", "dist/index.js"]
