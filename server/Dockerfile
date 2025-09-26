FROM node:22-alpine
WORKDIR /app

# copy package files and install all deps (needed for prisma generate)
COPY package*.json ./
RUN npm ci

# copy source and generate prisma client
COPY . .
RUN npx prisma generate

# remove dev deps to keep runtime image small
RUN npm prune --production

ENV PORT=3000
EXPOSE 3000

CMD ["npm", "run", "start:main"]
