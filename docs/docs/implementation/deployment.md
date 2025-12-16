---
sidebar_position: 3
---

# Deployment

## 프로덕션 배포 가이드

Multi-Agent 시스템을 프로덕션 환경에 배포하는 방법입니다.

## 배포 아키텍처

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        PRODUCTION ARCHITECTURE                           │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐             │
│   │   Load      │     │    API      │     │   Worker    │             │
│   │  Balancer   │────▶│  Gateway    │────▶│   Nodes     │             │
│   └─────────────┘     └─────────────┘     └─────────────┘             │
│                                                  │                      │
│                              ┌───────────────────┼───────────────────┐ │
│                              │                   │                   │ │
│                              ▼                   ▼                   ▼ │
│                       ┌───────────┐       ┌───────────┐       ┌───────┐│
│                       │   Redis   │       │  Postgres │       │  S3   ││
│                       │  (Cache)  │       │   (State) │       │(Files)││
│                       └───────────┘       └───────────┘       └───────┘│
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## Docker 배포

### Dockerfile

```dockerfile
# Dockerfile
FROM python:3.11-slim as builder

WORKDIR /app

# 의존성 설치
COPY pyproject.toml poetry.lock ./
RUN pip install poetry && \
    poetry config virtualenvs.create false && \
    poetry install --no-dev --no-interaction

# 애플리케이션 복사
COPY . .

# 프로덕션 이미지
FROM python:3.11-slim

WORKDIR /app

# 시스템 의존성
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# 비root 사용자
RUN useradd -m -u 1000 agent
USER agent

# 빌더에서 복사
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /app /app

# 헬스체크
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8000:8000"
    environment:
      - ENVIRONMENT=production
      - REDIS_URL=redis://redis:6379
      - DATABASE_URL=postgresql://user:pass@postgres:5432/agents
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    depends_on:
      - redis
      - postgres
    deploy:
      replicas: 3
      resources:
        limits:
          cpus: '2'
          memory: 4G
    networks:
      - agent-network

  worker:
    build: .
    command: celery -A app.worker worker -l info
    environment:
      - REDIS_URL=redis://redis:6379
      - DATABASE_URL=postgresql://user:pass@postgres:5432/agents
    depends_on:
      - redis
      - postgres
    deploy:
      replicas: 5
    networks:
      - agent-network

  redis:
    image: redis:7-alpine
    volumes:
      - redis-data:/data
    networks:
      - agent-network

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
      - POSTGRES_DB=agents
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - agent-network

volumes:
  redis-data:
  postgres-data:

networks:
  agent-network:
    driver: bridge
```

## Kubernetes 배포

### Deployment

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: multi-agent-api
  labels:
    app: multi-agent
    component: api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: multi-agent
      component: api
  template:
    metadata:
      labels:
        app: multi-agent
        component: api
    spec:
      containers:
        - name: api
          image: your-registry/multi-agent:v1.0.0
          ports:
            - containerPort: 8000
          env:
            - name: ENVIRONMENT
              value: "production"
            - name: REDIS_URL
              valueFrom:
                secretKeyRef:
                  name: multi-agent-secrets
                  key: redis-url
            - name: ANTHROPIC_API_KEY
              valueFrom:
                secretKeyRef:
                  name: multi-agent-secrets
                  key: anthropic-api-key
          resources:
            requests:
              cpu: "500m"
              memory: "1Gi"
            limits:
              cpu: "2"
              memory: "4Gi"
          livenessProbe:
            httpGet:
              path: /health
              port: 8000
            initialDelaySeconds: 10
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /ready
              port: 8000
            initialDelaySeconds: 5
            periodSeconds: 10
```

### Service & Ingress

```yaml
# k8s/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: multi-agent-api
spec:
  selector:
    app: multi-agent
    component: api
  ports:
    - port: 80
      targetPort: 8000
  type: ClusterIP

---
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: multi-agent-ingress
  annotations:
    nginx.ingress.kubernetes.io/rate-limit: "100"
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
spec:
  tls:
    - hosts:
        - api.example.com
      secretName: multi-agent-tls
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: multi-agent-api
                port:
                  number: 80
```

### HorizontalPodAutoscaler

```yaml
# k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: multi-agent-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: multi-agent-api
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
```

## 배포 체크리스트

### 배포 전

- [ ] 환경 변수 설정 확인
- [ ] 시크릿 관리 구성
- [ ] 데이터베이스 마이그레이션
- [ ] 로드 테스트 완료
- [ ] 롤백 계획 수립

### 배포 중

- [ ] Blue-Green 또는 Canary 배포
- [ ] 헬스체크 모니터링
- [ ] 에러율 모니터링
- [ ] 응답 시간 모니터링

### 배포 후

- [ ] 스모크 테스트 실행
- [ ] 메트릭 확인
- [ ] 로그 확인
- [ ] 알림 설정 확인
