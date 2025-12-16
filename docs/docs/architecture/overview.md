---
sidebar_position: 1
---

# Architecture Overview

## 전체 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           USER INTERFACE LAYER                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   CLI/API   │  │   Web UI    │  │   SDK       │  │   Webhook   │        │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘        │
└─────────┼────────────────┼────────────────┼────────────────┼────────────────┘
          │                │                │                │
          └────────────────┴────────────────┴────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          ORCHESTRATION LAYER                                 │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                         ORCHESTRATOR AGENT                           │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │   │
│  │  │Task Router  │  │ State Mgmt  │  │ Error Handle│                  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘                  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        │                           │                           │
        ▼                           ▼                           ▼
┌───────────────┐         ┌───────────────┐         ┌───────────────┐
│ PLANNING LAYER│         │EXECUTION LAYER│         │VALIDATION LAYER│
│               │         │               │         │               │
│ ┌───────────┐ │         │ ┌───────────┐ │         │ ┌───────────┐ │
│ │  Planner  │ │         │ │ Executor  │ │         │ │ Reviewer  │ │
│ └───────────┘ │         │ └───────────┘ │         │ └───────────┘ │
│               │         │       │       │         │               │
│               │         │ ┌─────┴─────┐ │         │ ┌───────────┐ │
│               │         │ │   Coder   │ │         │ │ Validator │ │
│               │         │ └───────────┘ │         │ └───────────┘ │
└───────────────┘         └───────────────┘         └───────────────┘
        │                           │                           │
        └───────────────────────────┼───────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          INFRASTRUCTURE LAYER                                │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   LLM API   │  │  Vector DB  │  │  Message Q  │  │  Observ.    │        │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 레이어별 책임

### 1. User Interface Layer

사용자와 시스템 간의 인터페이스를 제공합니다.

```typescript
interface UserRequest {
  task: string;
  context?: Record<string, unknown>;
  preferences?: {
    model?: string;
    maxIterations?: number;
    timeout?: number;
  };
  callbacks?: {
    onProgress?: (update: ProgressUpdate) => void;
    onComplete?: (result: TaskResult) => void;
    onError?: (error: AgentError) => void;
  };
}
```

### 2. Orchestration Layer

전체 워크플로우를 조율하고 관리합니다.

**핵심 책임:**
- Task Classification & Routing
- State Management
- Error Recovery
- Agent Lifecycle Management

```python
class OrchestrationLayer:
    def __init__(self):
        self.task_router = TaskRouter()
        self.state_manager = StateManager()
        self.error_handler = ErrorHandler()
        self.agent_pool = AgentPool()

    async def process(self, request: UserRequest) -> TaskResult:
        # 1. 태스크 분류 및 라우팅 결정
        routing_decision = await self.task_router.classify(request)

        # 2. 상태 초기화
        state = await self.state_manager.initialize(request)

        # 3. 에이전트 실행
        try:
            result = await self._execute_workflow(routing_decision, state)
            return result
        except AgentError as e:
            return await self.error_handler.handle(e, state)
```

### 3. Planning Layer

복잡한 태스크를 실행 가능한 단위로 분해합니다.

**분해 전략:**

```yaml
decomposition_strategies:
  sequential:
    description: "순차적으로 실행되어야 하는 태스크"
    example: "먼저 DB 스키마를 설계하고, 그 다음 API를 구현"

  parallel:
    description: "병렬로 실행 가능한 태스크"
    example: "프론트엔드와 백엔드를 동시에 개발"

  conditional:
    description: "조건에 따라 분기되는 태스크"
    example: "테스트 통과시 배포, 실패시 디버깅"

  iterative:
    description: "반복적으로 개선되는 태스크"
    example: "코드 리뷰 → 수정 → 재리뷰 사이클"
```

### 4. Execution Layer

실제 작업을 수행하는 에이전트들이 위치합니다.

```python
class ExecutionLayer:
    def __init__(self):
        self.executor = ExecutorAgent()
        self.coder = CoderAgent()
        self.specialized_agents = {
            "debugger": DebuggerAgent(),
            "tester": TesterAgent(),
            "documenter": DocumenterAgent()
        }

    async def execute_task(self, task: Task) -> TaskOutput:
        # 태스크 유형에 따른 에이전트 선택
        agent = self._select_agent(task.type)

        # 실행 컨텍스트 준비
        context = await self._prepare_context(task)

        # 에이전트 실행
        output = await agent.execute(task, context)

        return output
```

### 5. Validation Layer

결과물의 품질을 검증합니다.

```python
class ValidationLayer:
    def __init__(self):
        self.reviewer = ReviewerAgent()
        self.validator = ValidatorAgent()
        self.quality_gates = QualityGates()

    async def validate(self, output: TaskOutput) -> ValidationResult:
        # 1. 구조적 검증
        structural_check = await self.validator.check_structure(output)

        # 2. 품질 검토
        review_result = await self.reviewer.review(output)

        # 3. 품질 게이트 통과 여부
        gate_result = await self.quality_gates.evaluate(output)

        return ValidationResult(
            structural=structural_check,
            review=review_result,
            gates=gate_result
        )
```

### 6. Infrastructure Layer

외부 서비스 및 리소스와의 연동을 담당합니다.

| Component | Purpose | Example Services |
|-----------|---------|------------------|
| LLM API | 언어 모델 호출 | OpenAI, Anthropic, Azure |
| Vector DB | 임베딩 저장/검색 | Pinecone, Weaviate, Milvus |
| Message Queue | 비동기 통신 | Redis, RabbitMQ, Kafka |
| Observability | 모니터링/로깅 | Datadog, Prometheus, Jaeger |

## 데이터 흐름

```
┌──────────┐     ┌────────────┐     ┌─────────┐     ┌──────────┐
│  User    │────▶│Orchestrator│────▶│ Planner │────▶│Execution │
│  Request │     │            │     │         │     │          │
└──────────┘     └────────────┘     └─────────┘     └────┬─────┘
                       │                                  │
                       │                                  ▼
                       │           ┌────────────────────────────┐
                       │           │    Executor → Coder        │
                       │           │         ↓                  │
                       │           │    Generated Code          │
                       │           └────────────┬───────────────┘
                       │                        │
                       ▼                        ▼
                 ┌──────────┐           ┌──────────────┐
                 │  Result  │◀──────────│  Validation  │
                 │          │           │  Layer       │
                 └──────────┘           └──────────────┘
                       │                        │
                       │                 ┌──────┴──────┐
                       │                 │  Reviewer   │
                       │                 │  Validator  │
                       │                 └─────────────┘
                       ▼
                 ┌──────────┐
                 │  User    │
                 │  Output  │
                 └──────────┘
```

## 설계 원칙

### 1. Single Responsibility
각 에이전트는 하나의 명확한 책임만 가집니다.

### 2. Loose Coupling
에이전트 간 직접 의존성을 최소화하고, 메시지 기반으로 통신합니다.

### 3. High Cohesion
관련된 기능들은 동일한 에이전트 내에 그룹화합니다.

### 4. Fail-Safe
개별 에이전트의 실패가 전체 시스템에 영향을 미치지 않도록 합니다.

### 5. Observable
모든 에이전트 동작은 추적 가능하고 모니터링 가능해야 합니다.
