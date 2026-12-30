# 毛球日记 · 可选联机后端镜像（Node 24 + 内置 node:sqlite，无 npm 依赖）
FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production \
    PORT=4176 \
    PET_HOST=0.0.0.0 \
    PET_DB=/data/garden.sqlite

COPY . .
RUN rm -rf scripts .git .github _site node_modules garden.sqlite *.md Dockerfile fly.toml \
    && mkdir -p /data

EXPOSE 4176
VOLUME ["/data"]
CMD ["node", "server.cjs"]
