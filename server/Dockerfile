FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

RUN apk add --no-cache pandoc

COPY src ./src

RUN mkdir -p /data

EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
