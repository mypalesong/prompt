---
sidebar_position: 1
---

# Agents Overview

## 에이전트 시스템 개요

멀티 에이전트 시스템의 각 에이전트는 특정 역할과 책임을 가지며, 서로 협력하여 복잡한 태스크를 수행합니다.

### 에이전트 계층 구조

```
                        ┌─────────────────────────┐
                        │      ORCHESTRATOR       │
                        │   (Central Controller)  │
                        └───────────┬─────────────┘
                                    │
          ┌─────────────────────────┼─────────────────────────┐
          │                         │                         │
          ▼                         ▼                         ▼
  ┌───────────────┐        ┌───────────────┐        ┌───────────────┐
  │    PLANNER    │        │   EXECUTOR    │        │   REVIEWER    │
  │ (Strategist)  │        │  (Operator)   │        │   (Quality)   │
  └───────┬───────┘        └───────┬───────┘        └───────┬───────┘
          │                        │                        │
          │                  ┌─────┴─────┐                  │
          │                  │           │                  │
          ▼                  ▼           ▼                  ▼
  ┌─────────────┐    ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
  │  Sub-task   │    │   CODER     │  │   TESTER    │  │  VALIDATOR  │
  │  Planning   │    │ (Developer) │  │  (QA)       │  │  (Checker)  │
  └─────────────┘    └─────────────┘  └─────────────┘  └─────────────┘
                            │
                  ┌─────────┼─────────┐
                  │         │         │
                  ▼         ▼         ▼
           ┌──────────┐ ┌──────────┐ ┌──────────┐
           │ Debugger │ │Documenter│ │ Security │
           │          │ │          │ │ Auditor  │
           └──────────┘ └──────────┘ └──────────┘
```

## Core Agents 요약

| Agent | 역할 | 주요 책임 | 입력 | 출력 |
|-------|------|----------|------|------|
| **Orchestrator** | 지휘자 | 워크플로우 조율, 라우팅 | User Request | Task Assignment |
| **Planner** | 전략가 | 태스크 분해, 계획 수립 | Complex Task | Execution Plan |
| **Executor** | 실행자 | 계획 실행, 도구 호출 | Plan + Context | Execution Result |
| **Coder** | 개발자 | 코드 생성/수정 | Code Task | Code Output |
| **Reviewer** | 검토자 | 코드/결과물 검토 | Work Product | Review Report |
| **Validator** | 검증자 | 품질 검증, 테스트 | Output | Validation Result |

## 에이전트 상호작용 패턴

### 1. Sequential Handoff

```
Orchestrator → Planner → Executor → Coder → Reviewer → Validator
     │                                                      │
     └──────────────────── Result ◀─────────────────────────┘
```

### 2. Parallel Execution

```
                    Orchestrator
                         │
           ┌─────────────┼─────────────┐
           │             │             │
           ▼             ▼             ▼
        Coder A      Coder B       Coder C
           │             │             │
           └─────────────┼─────────────┘
                         │
                         ▼
                     Reviewer
```

### 3. Iterative Refinement

```
Coder ─────▶ Reviewer ─────▶ Validator
  ▲              │               │
  │              │ (issues)      │ (passed)
  │              ▼               ▼
  └────────── Feedback      Final Output
```

## 에이전트 공통 인터페이스

```python
from abc import ABC, abstractmethod
from typing import Generic, TypeVar

InputT = TypeVar('InputT')
OutputT = TypeVar('OutputT')

class BaseAgent(ABC, Generic[InputT, OutputT]):
    """모든 에이전트의 기본 클래스"""

    def __init__(
        self,
        agent_id: str,
        config: AgentConfig,
        llm_client: LLMClient
    ):
        self.agent_id = agent_id
        self.config = config
        self.llm = llm_client
        self.state = AgentState()

    @property
    @abstractmethod
    def agent_type(self) -> AgentType:
        """에이전트 유형 반환"""
        pass

    @property
    @abstractmethod
    def capabilities(self) -> List[Capability]:
        """에이전트 기능 목록"""
        pass

    @abstractmethod
    async def execute(
        self,
        input: InputT,
        context: ExecutionContext
    ) -> OutputT:
        """메인 실행 로직"""
        pass

    @abstractmethod
    def build_prompt(
        self,
        input: InputT,
        context: ExecutionContext
    ) -> str:
        """실행을 위한 프롬프트 구성"""
        pass

    async def pre_execute(self, input: InputT) -> None:
        """실행 전 훅"""
        self.state.status = AgentStatus.BUSY
        await self._log_execution_start(input)

    async def post_execute(self, output: OutputT) -> None:
        """실행 후 훅"""
        self.state.status = AgentStatus.IDLE
        await self._log_execution_end(output)

    async def handle_error(self, error: Exception) -> None:
        """에러 처리"""
        self.state.status = AgentStatus.ERROR
        await self._log_error(error)
```

## 에이전트 설정

### AgentConfig 스키마

```yaml
agent_config:
  # 기본 설정
  base:
    max_iterations: 10
    timeout_seconds: 300
    retry_count: 3

  # LLM 설정
  llm:
    model: "claude-3-opus"
    temperature: 0.7
    max_tokens: 4096
    top_p: 0.95

  # 메모리 설정
  memory:
    short_term_capacity: 10
    enable_long_term: true
    embedding_model: "text-embedding-3-small"

  # 도구 설정
  tools:
    enabled:
      - code_execution
      - file_operations
      - web_search
    permissions:
      code_execution: "sandboxed"
      file_operations: "restricted"

  # 안전 설정
  safety:
    content_filter: true
    output_validation: true
    rate_limiting:
      requests_per_minute: 60
```

### 에이전트별 설정 예시

```python
# Orchestrator 설정
orchestrator_config = AgentConfig(
    base=BaseConfig(
        max_iterations=1,  # 라우팅만 수행
        timeout_seconds=30
    ),
    llm=LLMConfig(
        model="claude-3-haiku",  # 빠른 응답 필요
        temperature=0.3,  # 일관된 라우팅
        max_tokens=500
    ),
    tools=ToolConfig(
        enabled=[]  # 도구 불필요
    )
)

# Coder 설정
coder_config = AgentConfig(
    base=BaseConfig(
        max_iterations=5,  # 반복 개선 허용
        timeout_seconds=600  # 긴 코드 생성
    ),
    llm=LLMConfig(
        model="claude-3-opus",  # 고품질 코드 생성
        temperature=0.2,  # 정확한 코드
        max_tokens=8192
    ),
    tools=ToolConfig(
        enabled=["code_execution", "file_operations"],
        permissions={
            "code_execution": "sandboxed",
            "file_operations": "restricted"
        }
    )
)
```

## 에이전트 라이프사이클

```
┌──────────────────────────────────────────────────────────────────┐
│                    AGENT LIFECYCLE                                │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│   ┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐  │
│   │ CREATED │────▶│  READY  │────▶│  BUSY   │────▶│COMPLETING│  │
│   └─────────┘     └────┬────┘     └────┬────┘     └────┬────┘  │
│                        │               │               │        │
│                        │               │               ▼        │
│                        │               │          ┌─────────┐  │
│                        │               │          │COMPLETED│  │
│                        │               │          └─────────┘  │
│                        │               │                       │
│                        │               ▼                       │
│                        │          ┌─────────┐                  │
│                        │          │  ERROR  │                  │
│                        │          └────┬────┘                  │
│                        │               │                       │
│                        ▼               ▼                       │
│                   ┌─────────┐     ┌─────────┐                  │
│                   │SHUTDOWN │◀────│RECOVERING│                 │
│                   └─────────┘     └─────────┘                  │
│                                                                │
└──────────────────────────────────────────────────────────────────┘
```

### 라이프사이클 관리

```python
class AgentLifecycleManager:
    """에이전트 라이프사이클 관리"""

    def __init__(self, agent_pool: AgentPool):
        self.pool = agent_pool
        self.health_checker = HealthChecker()

    async def create_agent(
        self,
        agent_type: AgentType,
        config: AgentConfig
    ) -> BaseAgent:
        """에이전트 생성"""
        agent = AgentFactory.create(agent_type, config)
        await agent.initialize()
        self.pool.register(agent)
        return agent

    async def shutdown_agent(self, agent_id: str) -> None:
        """에이전트 종료"""
        agent = self.pool.get(agent_id)
        if agent:
            await agent.cleanup()
            self.pool.unregister(agent_id)

    async def health_check(self) -> Dict[str, HealthStatus]:
        """전체 에이전트 헬스 체크"""
        results = {}
        for agent_id, agent in self.pool.agents.items():
            results[agent_id] = await self.health_checker.check(agent)
        return results

    async def recover_agent(self, agent_id: str) -> bool:
        """에이전트 복구 시도"""
        agent = self.pool.get(agent_id)
        if not agent:
            return False

        try:
            await agent.reset()
            agent.state.status = AgentStatus.READY
            return True
        except Exception as e:
            logger.error(f"Failed to recover agent {agent_id}: {e}")
            return False
```

## 다음 단계

각 에이전트의 상세한 설명과 프롬프트 템플릿은 다음 문서들을 참조하세요:

- [Orchestrator](/docs/agents/orchestrator) - 전체 시스템 조율
- [Planner](/docs/agents/planner) - 태스크 계획 수립
- [Executor](/docs/agents/executor) - 계획 실행
- [Coder](/docs/agents/coder) - 코드 생성
- [Reviewer](/docs/agents/reviewer) - 결과물 검토
- [Validator](/docs/agents/validator) - 품질 검증
