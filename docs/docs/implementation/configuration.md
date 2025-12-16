---
sidebar_position: 2
---

# Configuration

## 설정 상세 가이드

Multi-Agent 시스템의 모든 설정 옵션을 설명합니다.

## 설정 파일 구조

```yaml
# config/agents.yaml - 전체 구조
system:
  # 시스템 레벨 설정

agents:
  # 에이전트별 설정

execution:
  # 실행 관련 설정

quality_gates:
  # 품질 게이트 설정

security:
  # 보안 설정

observability:
  # 모니터링/로깅 설정
```

## System 설정

```yaml
system:
  name: "Production Multi-Agent System"
  version: "1.0.0"
  environment: "production"  # development | staging | production

  # 리소스 제한
  resource_limits:
    max_concurrent_sessions: 100
    max_agents_per_session: 10
    max_memory_mb: 4096
    max_cpu_percent: 80

  # 캐시 설정
  cache:
    enabled: true
    backend: "redis"  # memory | redis | memcached
    ttl_seconds: 3600
    max_size_mb: 512

  # 기능 플래그
  feature_flags:
    enable_parallel_execution: true
    enable_auto_retry: true
    enable_caching: true
    enable_telemetry: true
```

## Agent 설정

### 공통 에이전트 설정

```yaml
agents:
  # 기본값 (모든 에이전트에 적용)
  defaults:
    model: "claude-3-opus-20240229"
    temperature: 0.7
    max_tokens: 4096
    timeout_seconds: 120
    retry_config:
      max_retries: 3
      initial_delay: 1.0
      max_delay: 30.0
      exponential_base: 2.0
```

### 개별 에이전트 설정

```yaml
agents:
  orchestrator:
    model: "claude-3-opus-20240229"
    temperature: 0.3        # 낮은 온도로 일관된 라우팅
    max_tokens: 2048
    timeout_seconds: 30
    system_prompt: "prompts/orchestrator.md"  # 커스텀 프롬프트
    capabilities:
      - task_routing
      - workflow_coordination
      - error_management

  planner:
    model: "claude-3-opus-20240229"
    temperature: 0.5
    max_tokens: 4096
    timeout_seconds: 120
    capabilities:
      - task_decomposition
      - dependency_analysis
      - risk_assessment
    planning_config:
      max_subtasks: 10
      require_acceptance_criteria: true
      require_risk_assessment: true

  coder:
    model: "claude-3-opus-20240229"
    temperature: 0.2        # 낮은 온도로 정확한 코드
    max_tokens: 8192        # 긴 코드 생성 지원
    timeout_seconds: 300
    capabilities:
      - code_generation
      - code_modification
      - refactoring
    coding_config:
      supported_languages:
        - python
        - typescript
        - javascript
        - go
      enforce_type_hints: true
      max_function_length: 50
      max_complexity: 10

  reviewer:
    model: "claude-3-sonnet-20240229"  # 비용 효율적 모델
    temperature: 0.3
    max_tokens: 4096
    timeout_seconds: 120
    capabilities:
      - code_review
      - security_audit
      - best_practice_check
    review_config:
      dimensions:
        - correctness
        - security
        - performance
        - maintainability
        - style
      severity_threshold: "medium"

  validator:
    model: "claude-3-haiku-20240307"  # 빠른 검증용
    temperature: 0.1
    max_tokens: 2048
    timeout_seconds: 60
    capabilities:
      - schema_validation
      - test_execution
      - quality_gate_check
```

## Execution 설정

```yaml
execution:
  # 기본 실행 설정
  max_iterations: 10
  timeout_seconds: 300
  enable_parallel: true

  # 샌드박스 설정
  sandbox:
    enabled: true
    type: "docker"  # docker | firecracker | none
    docker_config:
      image: "python:3.11-slim"
      memory_limit: "512m"
      cpu_limit: 1.0
      network_mode: "none"
      read_only: true
      timeout_seconds: 30

  # 재시도 설정
  retry:
    enabled: true
    max_retries: 3
    retryable_errors:
      - "timeout"
      - "rate_limit"
      - "connection_error"
    backoff:
      type: "exponential"  # fixed | exponential
      initial_delay: 1.0
      max_delay: 60.0

  # 병렬 실행 설정
  parallelism:
    max_parallel_agents: 5
    max_parallel_tasks: 10
    queue_size: 100
```

## Quality Gates 설정

```yaml
quality_gates:
  # 코드 품질 게이트
  code_quality:
    enabled: true
    coverage_minimum: 80
    max_complexity: 10
    max_duplication_percent: 5
    require_docstrings: true
    require_type_hints: true

  # 보안 게이트
  security:
    enabled: true
    require_security_review: true
    block_on_critical: true
    block_on_high: true
    allowed_vulnerability_age_days: 30

  # 성능 게이트
  performance:
    enabled: true
    max_response_time_ms: 1000
    max_memory_usage_mb: 256
    max_cpu_percent: 50

  # 커스텀 게이트
  custom:
    - name: "naming_convention"
      description: "Check naming conventions"
      command: "pylint --disable=all --enable=C0103"
      threshold: 0
```

## Security 설정

```yaml
security:
  # 인증/인가
  authentication:
    enabled: true
    type: "api_key"  # api_key | oauth2 | jwt
    api_key_header: "X-API-Key"

  # 입력 검증
  input_validation:
    enabled: true
    max_input_length: 100000
    blocked_patterns:
      - "(?i)password\\s*="
      - "(?i)api_key\\s*="
      - "(?i)secret\\s*="

  # 출력 필터링
  output_filtering:
    enabled: true
    redact_patterns:
      - "\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b"  # 이메일
      - "\\b\\d{4}[- ]?\\d{4}[- ]?\\d{4}[- ]?\\d{4}\\b"  # 신용카드

  # 허용 목록
  allowlists:
    allowed_domains: []  # 비어있으면 모든 도메인 차단
    allowed_file_extensions:
      - ".py"
      - ".js"
      - ".ts"
      - ".yaml"
      - ".json"
    allowed_commands:
      - "python"
      - "node"
      - "npm"
      - "pytest"
```

## Observability 설정

```yaml
observability:
  # 로깅
  logging:
    level: "INFO"  # DEBUG | INFO | WARNING | ERROR
    format: "json"  # text | json
    output:
      - type: "console"
      - type: "file"
        path: "logs/agent.log"
        rotation: "daily"
        retention_days: 30

  # 메트릭
  metrics:
    enabled: true
    backend: "prometheus"  # prometheus | statsd | datadog
    prefix: "multi_agent"
    export_interval_seconds: 15

  # 트레이싱
  tracing:
    enabled: true
    backend: "jaeger"  # jaeger | zipkin | datadog
    sample_rate: 0.1  # 10% 샘플링
    jaeger_config:
      agent_host: "localhost"
      agent_port: 6831

  # 알림
  alerting:
    enabled: true
    channels:
      - type: "slack"
        webhook_url: "${SLACK_WEBHOOK_URL}"
        severity_threshold: "high"
      - type: "pagerduty"
        service_key: "${PAGERDUTY_KEY}"
        severity_threshold: "critical"
```

## 환경별 설정

```yaml
# config/agents.development.yaml
system:
  environment: "development"

agents:
  defaults:
    model: "claude-3-haiku-20240307"  # 개발시 비용 절감

execution:
  sandbox:
    enabled: false  # 개발시 샌드박스 비활성화

observability:
  logging:
    level: "DEBUG"
```

```yaml
# config/agents.production.yaml
system:
  environment: "production"

agents:
  defaults:
    model: "claude-3-opus-20240229"

execution:
  sandbox:
    enabled: true

security:
  authentication:
    enabled: true

observability:
  logging:
    level: "INFO"
  tracing:
    enabled: true
```
