---
sidebar_position: 4
---

# Monitoring

## 모니터링 가이드

Multi-Agent 시스템의 관측성(Observability)을 위한 모니터링 설정입니다.

## 핵심 메트릭

### 시스템 메트릭

```yaml
system_metrics:
  # 처리량
  - name: requests_total
    type: counter
    description: "Total number of requests"
    labels: [agent_type, status]

  # 지연 시간
  - name: request_duration_seconds
    type: histogram
    description: "Request duration in seconds"
    labels: [agent_type, task_type]
    buckets: [0.1, 0.5, 1, 2, 5, 10, 30, 60, 120]

  # 동시 실행
  - name: concurrent_executions
    type: gauge
    description: "Number of concurrent executions"
    labels: [agent_type]

  # 에러율
  - name: errors_total
    type: counter
    description: "Total number of errors"
    labels: [agent_type, error_type]
```

### 에이전트 메트릭

```yaml
agent_metrics:
  # LLM 호출
  - name: llm_calls_total
    type: counter
    labels: [agent_type, model, status]

  - name: llm_tokens_total
    type: counter
    labels: [agent_type, model, direction]  # input/output

  - name: llm_latency_seconds
    type: histogram
    labels: [agent_type, model]

  # 태스크 처리
  - name: tasks_completed_total
    type: counter
    labels: [agent_type, task_type, status]

  - name: task_duration_seconds
    type: histogram
    labels: [agent_type, task_type]
```

## Prometheus 설정

```yaml
# prometheus/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

rule_files:
  - "alerts/*.yml"

scrape_configs:
  - job_name: 'multi-agent'
    static_configs:
      - targets: ['api:8000']
    metrics_path: '/metrics'

  - job_name: 'multi-agent-workers'
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_label_app]
        regex: multi-agent
        action: keep
```

### 알림 규칙

```yaml
# prometheus/alerts/agent_alerts.yml
groups:
  - name: multi-agent-alerts
    rules:
      # 높은 에러율
      - alert: HighErrorRate
        expr: |
          sum(rate(errors_total[5m])) /
          sum(rate(requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value | humanizePercentage }}"

      # 느린 응답
      - alert: SlowResponseTime
        expr: |
          histogram_quantile(0.95,
            rate(request_duration_seconds_bucket[5m])
          ) > 10
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Slow response time detected"
          description: "P95 latency is {{ $value }}s"

      # LLM 비용 급증
      - alert: HighTokenUsage
        expr: |
          sum(increase(llm_tokens_total[1h])) > 1000000
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: "High token usage detected"
          description: "Token usage in last hour: {{ $value }}"
```

## Grafana 대시보드

```json
{
  "dashboard": {
    "title": "Multi-Agent System Overview",
    "panels": [
      {
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(requests_total[5m])) by (agent_type)",
            "legendFormat": "{{agent_type}}"
          }
        ]
      },
      {
        "title": "Response Time (P95)",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, sum(rate(request_duration_seconds_bucket[5m])) by (le, agent_type))",
            "legendFormat": "{{agent_type}}"
          }
        ]
      },
      {
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(errors_total[5m])) by (agent_type) / sum(rate(requests_total[5m])) by (agent_type) * 100",
            "legendFormat": "{{agent_type}}"
          }
        ]
      },
      {
        "title": "Token Usage",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(increase(llm_tokens_total[1h])) by (agent_type, direction)",
            "legendFormat": "{{agent_type}} - {{direction}}"
          }
        ]
      },
      {
        "title": "Active Agents",
        "type": "gauge",
        "targets": [
          {
            "expr": "sum(concurrent_executions)"
          }
        ]
      }
    ]
  }
}
```

## 로깅 설정

### 구조화된 로깅

```python
import structlog

logger = structlog.get_logger()

# 에이전트 실행 로그
logger.info(
    "agent_execution_started",
    agent_type="coder",
    task_id="task_001",
    session_id="session_xyz"
)

# LLM 호출 로그
logger.info(
    "llm_call",
    agent_type="coder",
    model="claude-3-opus",
    input_tokens=1500,
    output_tokens=2000,
    latency_ms=3500
)

# 에러 로그
logger.error(
    "task_execution_failed",
    agent_type="coder",
    task_id="task_001",
    error_type="timeout",
    error_message="LLM request timed out",
    retry_count=3
)
```

### ELK Stack 설정

```yaml
# filebeat/filebeat.yml
filebeat.inputs:
  - type: container
    paths:
      - '/var/lib/docker/containers/*/*.log'
    processors:
      - add_kubernetes_metadata: ~

output.elasticsearch:
  hosts: ["elasticsearch:9200"]
  indices:
    - index: "multi-agent-%{+yyyy.MM.dd}"

# Kibana index pattern
# multi-agent-*
```

## 트레이싱 설정

### OpenTelemetry 통합

```python
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.jaeger.thrift import JaegerExporter

# 트레이서 설정
provider = TracerProvider()
processor = BatchSpanProcessor(JaegerExporter(
    agent_host_name="jaeger",
    agent_port=6831
))
provider.add_span_processor(processor)
trace.set_tracer_provider(provider)

tracer = trace.get_tracer(__name__)

# 사용 예시
async def execute_task(task: Task):
    with tracer.start_as_current_span("execute_task") as span:
        span.set_attribute("task.id", task.id)
        span.set_attribute("task.type", task.type)
        span.set_attribute("agent.type", "coder")

        # 하위 스팬
        with tracer.start_as_current_span("llm_call"):
            result = await llm.generate(prompt)

        return result
```

## 비용 모니터링

```python
class CostTracker:
    """LLM 비용 추적"""

    PRICING = {
        "claude-3-opus": {"input": 0.015, "output": 0.075},
        "claude-3-sonnet": {"input": 0.003, "output": 0.015},
        "claude-3-haiku": {"input": 0.00025, "output": 0.00125}
    }

    def track(self, model: str, input_tokens: int, output_tokens: int):
        pricing = self.PRICING.get(model, {"input": 0, "output": 0})

        cost = (
            (input_tokens / 1000) * pricing["input"] +
            (output_tokens / 1000) * pricing["output"]
        )

        # 메트릭 발행
        metrics.counter(
            "llm_cost_usd",
            cost,
            tags={"model": model}
        )

        return cost
```
