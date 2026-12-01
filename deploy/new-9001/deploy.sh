#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")"
exec 9>/vdbdata/ktzx/new-9001-deploy.lock
flock -n 9 || { echo '另一个9001发布正在执行，请稍后重试'; exit 1; }
test -s dist/index.html
container=ktzx-new-web-frontend-1
test "$(docker inspect -f '{{.State.Running}}' "$container")" = true
previous=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$container")
test -f "$previous"
printf '%s\n' "$previous" > previous-compose-path.txt
# 从实际运行容器复制现行路由，避免修改旧9000或过时的配置副本。
mkdir conf.d
docker cp "$container:/etc/nginx/conf.d/." conf.d/
find dist -type d -exec chmod 755 {} +
find dist -type f -exec chmod 644 {} +
cat > docker-compose.yml <<'EOF'
services:
  frontend:
    image: nginx:alpine
    ports:
      - "9001:80"
    volumes:
      - ./dist:/usr/share/nginx/html/dist:ro
      - ./conf.d:/etc/nginx/conf.d:ro
    networks:
      - mynetwork
networks:
  mynetwork:
    external: true
    name: smarttt-backend_mynetwork
EOF
docker compose -p ktzx-new-web -f docker-compose.yml config --quiet
docker compose -p ktzx-new-web -f docker-compose.yml run --rm --no-deps frontend nginx -t
rollback() {
  status=$?
  trap - ERR
  echo '前端发布失败，恢复上一次Compose配置'
  docker compose -p ktzx-new-web -f "$previous" up -d --no-build --pull never || echo '自动恢复失败，需要人工处理'
  exit "$status"
}
trap rollback ERR
docker compose -p ktzx-new-web -f docker-compose.yml up -d --no-build --pull never frontend
ready=false
for attempt in $(seq 1 20); do
  if curl -fsS --max-time 5 http://127.0.0.1:9001/ -o response.html && cmp -s dist/index.html response.html; then
    ready=true; break
  fi
  sleep 2
done
test "$ready" = true
trap - ERR
echo "9001前端发布成功：$PWD；登录及业务功能仍需人工验收"
