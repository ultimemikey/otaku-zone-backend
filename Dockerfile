FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .

RUN npm run build
RUN npx prisma migrate deploy

EXPOSE 3000

CMD ["node", "dist/main"]