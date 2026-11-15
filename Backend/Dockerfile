FROM node:22-alpine

WORKDIR /app

# El schema va antes de instalar: el `postinstall` genera el cliente de Prisma.
COPY package*.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .

EXPOSE 3000

# Aplica las migraciones pendientes y levanta la API.
CMD ["npm", "run", "docker:start"]
