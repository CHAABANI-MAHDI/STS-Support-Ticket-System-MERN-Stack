# ---- build the React client ----
FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---- production image: Express serves the API + built client ----
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server
COPY server/ ./server/
COPY --from=client /app/client/dist ./client/dist
RUN mkdir -p server/uploads && chown -R node:node /app
USER node
EXPOSE 5000
CMD ["node", "server/src/server.js"]
