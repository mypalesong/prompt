---
sidebar_position: 1
---

# Getting Started

## 빠른 시작 가이드

Multi-Agent Orchestration 시스템을 빠르게 시작하는 방법입니다.

## 설치

### 요구사항

- Python 3.11+
- Node.js 18+ (선택적, 프론트엔드)
- Docker (선택적, 샌드박스)
- Redis (선택적, 분산 환경)

### 패키지 설치

```bash
# 가상환경 생성
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 패키지 설치
pip install multi-agent-orchestrator

# 또는 소스에서 설치
git clone https://github.com/example/multi-agent-orchestrator.git
cd multi-agent-orchestrator
pip install -e .
```

## 기본 설정

### 환경 변수

```bash
# .env 파일 생성
cat > .env << EOF
# LLM Provider
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_api_key_here

# 또는 OpenAI
# LLM_PROVIDER=openai
# OPENAI_API_KEY=your_api_key_here

# 시스템 설정
LOG_LEVEL=INFO
MAX_CONCURRENT_AGENTS=5
DEFAULT_TIMEOUT=300

# 선택적: Redis (분산 환경)
# REDIS_URL=redis://localhost:6379
EOF
```

### 설정 파일

```yaml
# config/agents.yaml
system:
  name: "Multi-Agent System"
  version: "1.0.0"
  environment: "development"

agents:
  orchestrator:
    model: "claude-3-opus-20240229"
    temperature: 0.3
    max_tokens: 2048

  planner:
    model: "claude-3-opus-20240229"
    temperature: 0.5
    max_tokens: 4096

  coder:
    model: "claude-3-opus-20240229"
    temperature: 0.2
    max_tokens: 8192

  reviewer:
    model: "claude-3-sonnet-20240229"
    temperature: 0.3
    max_tokens: 4096

  validator:
    model: "claude-3-haiku-20240307"
    temperature: 0.1
    max_tokens: 2048

execution:
  max_iterations: 10
  timeout_seconds: 300
  enable_parallel: true
  sandbox_enabled: true

quality_gates:
  code_coverage_min: 80
  max_complexity: 10
  security_scan_required: true
```

## 첫 번째 실행

### Python SDK 사용

```python
from multi_agent import AgentOrchestrator, AgentConfig
import asyncio

async def main():
    # 시스템 초기화
    orchestrator = AgentOrchestrator(
        config=AgentConfig.from_file("config/agents.yaml")
    )

    # 태스크 실행
    result = await orchestrator.execute(
        task="피보나치 수열의 처음 10개 숫자를 계산하는 함수를 Python으로 작성해줘",
        context={
            "language": "python",
            "style_guide": "PEP 8"
        }
    )

    # 결과 출력
    print(f"Status: {result.status}")
    print(f"Generated Code:\n{result.output.code}")

if __name__ == "__main__":
    asyncio.run(main())
```

### CLI 사용

```bash
# 단순 실행
multi-agent run "피보나치 함수 작성"

# 옵션 포함 실행
multi-agent run \
  --task "REST API 구현" \
  --language python \
  --framework fastapi \
  --output-dir ./output \
  --verbose

# 대화형 모드
multi-agent interactive
```

## 프로젝트 구조

```
my-project/
├── config/
│   ├── agents.yaml          # 에이전트 설정
│   ├── prompts/             # 커스텀 프롬프트
│   │   ├── orchestrator.md
│   │   ├── coder.md
│   │   └── reviewer.md
│   └── tools/               # 커스텀 도구 정의
│       └── custom_tools.yaml
├── src/
│   └── ...                  # 애플리케이션 코드
├── tests/
│   └── ...                  # 테스트 코드
├── .env                     # 환경 변수
└── pyproject.toml           # 프로젝트 설정
```

## 기본 예제

### 코드 생성

```python
result = await orchestrator.execute(
    task="사용자 인증 API를 구현해줘",
    context={
        "language": "python",
        "framework": "fastapi",
        "database": "postgresql",
        "requirements": [
            "JWT 기반 인증",
            "회원가입, 로그인, 로그아웃",
            "비밀번호 해싱"
        ]
    }
)
```

### 코드 리뷰

```python
from pathlib import Path

code_to_review = Path("src/auth/service.py").read_text()

result = await orchestrator.review(
    code=code_to_review,
    focus_areas=["security", "performance", "best_practices"]
)

print(f"Verdict: {result.verdict}")
for finding in result.findings:
    print(f"[{finding.severity}] {finding.title}")
```

### 버그 수정

```python
result = await orchestrator.debug(
    error_message="TypeError: 'NoneType' object is not subscriptable",
    stack_trace=traceback_string,
    code_context=relevant_code
)

print(f"Root Cause: {result.root_cause}")
print(f"Fix: {result.suggested_fix}")
```

## 다음 단계

1. [Configuration](/docs/implementation/configuration) - 상세 설정 방법
2. [Deployment](/docs/implementation/deployment) - 프로덕션 배포
3. [Monitoring](/docs/implementation/monitoring) - 모니터링 설정
