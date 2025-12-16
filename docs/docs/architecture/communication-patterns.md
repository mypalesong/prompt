---
sidebar_position: 3
---

# Communication Patterns

## 에이전트 간 통신 아키텍처

### 통신 패턴 개요

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     COMMUNICATION PATTERNS                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  1. REQUEST-RESPONSE        2. PUBLISH-SUBSCRIBE                        │
│     ┌───┐    ┌───┐            ┌───┐                                    │
│     │ A │───▶│ B │            │ A │───┐                                │
│     └───┘◀───└───┘            └───┘   │   ┌───┐                        │
│                                   ┌───▼───┤ B │                        │
│  3. EVENT SOURCING           │ Topic │   └───┘                        │
│     ┌──────────────┐             └───┬───┐                              │
│     │ Event Store  │                 │   │ ┌───┐                       │
│     └──────┬───────┘                 └───┼─┤ C │                       │
│            │                             │ └───┘                        │
│     ┌──────▼───────┐                                                   │
│     │ State = Σ(e) │          4. CHOREOGRAPHY                          │
│     └──────────────┘             ┌───┐   ┌───┐   ┌───┐                 │
│                                  │ A │──▶│ B │──▶│ C │                 │
│                                  └─▲─┘   └───┘   └─┬─┘                 │
│                                    └───────────────┘                    │
└─────────────────────────────────────────────────────────────────────────┘
```

## 1. Request-Response Pattern

### 동기식 통신

```python
from dataclasses import dataclass
from typing import Generic, TypeVar

T = TypeVar('T')

@dataclass
class AgentRequest(Generic[T]):
    request_id: str
    source_agent: str
    target_agent: str
    action: str
    payload: T
    timeout: int = 30000
    retry_config: RetryConfig = None

@dataclass
class AgentResponse(Generic[T]):
    request_id: str
    status: ResponseStatus
    payload: T
    metadata: ResponseMetadata
    error: AgentError = None

class RequestResponseCommunicator:
    def __init__(self, timeout: int = 30000):
        self.pending_requests: Dict[str, asyncio.Future] = {}
        self.timeout = timeout

    async def send_request(
        self,
        target: str,
        action: str,
        payload: Any
    ) -> AgentResponse:
        """동기식 요청 전송 및 응답 대기"""

        request = AgentRequest(
            request_id=self._generate_id(),
            source_agent=self.agent_id,
            target_agent=target,
            action=action,
            payload=payload
        )

        # 응답 대기를 위한 Future 생성
        future = asyncio.get_event_loop().create_future()
        self.pending_requests[request.request_id] = future

        try:
            # 요청 전송
            await self.message_broker.publish(
                topic=f"agent.{target}.requests",
                message=request
            )

            # 응답 대기 (타임아웃 포함)
            response = await asyncio.wait_for(
                future,
                timeout=self.timeout / 1000
            )

            return response

        except asyncio.TimeoutError:
            raise AgentTimeoutError(
                f"Request to {target} timed out after {self.timeout}ms"
            )

        finally:
            del self.pending_requests[request.request_id]
```

### 요청-응답 프롬프트 템플릿

```yaml
request_prompt_template: |
  # Agent Communication Request

  ## Source Agent
  - Agent ID: {{source_agent}}
  - Role: {{source_role}}

  ## Request Details
  - Action: {{action}}
  - Priority: {{priority}}
  - Deadline: {{deadline}}

  ## Payload
  {{payload}}

  ## Expected Response Format
  ```json
  {
    "status": "success | failure | partial",
    "result": { ... },
    "confidence": 0.0-1.0,
    "reasoning": "..."
  }
  ```

  ## Instructions
  Process this request and respond in the specified format.
  If you cannot complete the request, explain why in the reasoning field.
```

## 2. Publish-Subscribe Pattern

### 이벤트 기반 비동기 통신

```python
from enum import Enum
from typing import Callable, List

class EventType(Enum):
    TASK_CREATED = "task.created"
    TASK_STARTED = "task.started"
    TASK_COMPLETED = "task.completed"
    TASK_FAILED = "task.failed"
    CODE_GENERATED = "code.generated"
    REVIEW_REQUESTED = "review.requested"
    REVIEW_COMPLETED = "review.completed"
    VALIDATION_PASSED = "validation.passed"
    VALIDATION_FAILED = "validation.failed"

@dataclass
class Event:
    event_id: str
    event_type: EventType
    source_agent: str
    timestamp: datetime
    payload: Dict[str, Any]
    correlation_id: str  # 연관된 요청 추적용

class EventBus:
    def __init__(self):
        self.subscribers: Dict[EventType, List[Callable]] = defaultdict(list)
        self.event_store: List[Event] = []

    def subscribe(
        self,
        event_type: EventType,
        handler: Callable[[Event], Awaitable[None]]
    ) -> str:
        """이벤트 타입에 핸들러 등록"""
        subscription_id = self._generate_subscription_id()
        self.subscribers[event_type].append({
            "id": subscription_id,
            "handler": handler
        })
        return subscription_id

    async def publish(self, event: Event) -> None:
        """이벤트 발행 및 구독자에게 전달"""

        # 이벤트 저장
        self.event_store.append(event)

        # 구독자들에게 비동기로 전달
        handlers = self.subscribers.get(event.event_type, [])
        tasks = [
            self._safe_invoke(sub["handler"], event)
            for sub in handlers
        ]

        await asyncio.gather(*tasks, return_exceptions=True)

    async def _safe_invoke(
        self,
        handler: Callable,
        event: Event
    ) -> None:
        """에러 격리를 위한 안전한 핸들러 호출"""
        try:
            await handler(event)
        except Exception as e:
            logger.error(f"Handler error for {event.event_type}: {e}")
```

### 이벤트 구독 예시

```python
class ReviewerAgent:
    def __init__(self, event_bus: EventBus):
        self.event_bus = event_bus
        self._setup_subscriptions()

    def _setup_subscriptions(self):
        """이벤트 구독 설정"""

        # 코드 생성 완료 이벤트 구독
        self.event_bus.subscribe(
            EventType.CODE_GENERATED,
            self._handle_code_generated
        )

    async def _handle_code_generated(self, event: Event) -> None:
        """코드 생성 완료시 자동으로 리뷰 시작"""

        code = event.payload["code"]
        context = event.payload["context"]

        # 리뷰 수행
        review_result = await self.review_code(code, context)

        # 리뷰 완료 이벤트 발행
        await self.event_bus.publish(Event(
            event_id=self._generate_id(),
            event_type=EventType.REVIEW_COMPLETED,
            source_agent=self.agent_id,
            timestamp=datetime.utcnow(),
            payload={"review": review_result},
            correlation_id=event.correlation_id
        ))
```

## 3. Event Sourcing Pattern

### 상태 관리를 위한 이벤트 소싱

```python
@dataclass
class StateEvent:
    event_id: str
    aggregate_id: str
    event_type: str
    event_data: Dict[str, Any]
    timestamp: datetime
    version: int

class EventSourcedState:
    def __init__(self, aggregate_id: str):
        self.aggregate_id = aggregate_id
        self.events: List[StateEvent] = []
        self.current_state: Dict[str, Any] = {}
        self.version: int = 0

    def apply_event(self, event: StateEvent) -> None:
        """이벤트를 적용하여 상태 업데이트"""

        # 이벤트 타입에 따른 상태 변경
        handler = self._get_event_handler(event.event_type)
        self.current_state = handler(self.current_state, event.event_data)

        # 이벤트 저장 및 버전 증가
        self.events.append(event)
        self.version = event.version

    def rebuild_state(self) -> Dict[str, Any]:
        """이벤트들로부터 상태 재구성"""
        state = {}
        for event in sorted(self.events, key=lambda e: e.version):
            handler = self._get_event_handler(event.event_type)
            state = handler(state, event.event_data)
        return state

    def _get_event_handler(self, event_type: str) -> Callable:
        handlers = {
            "task_created": self._handle_task_created,
            "task_assigned": self._handle_task_assigned,
            "task_progress_updated": self._handle_progress_updated,
            "task_completed": self._handle_task_completed,
        }
        return handlers.get(event_type, self._handle_unknown)

    @staticmethod
    def _handle_task_created(state: Dict, data: Dict) -> Dict:
        return {
            **state,
            "status": "created",
            "task_id": data["task_id"],
            "description": data["description"],
            "created_at": data["timestamp"]
        }

    @staticmethod
    def _handle_task_assigned(state: Dict, data: Dict) -> Dict:
        return {
            **state,
            "status": "assigned",
            "assigned_to": data["agent_id"],
            "assigned_at": data["timestamp"]
        }
```

## 4. Choreography Pattern

### 분산 워크플로우 조율

```python
class ChoreographyCoordinator:
    """
    각 에이전트가 자율적으로 다음 단계를 결정하는 분산 조율 패턴
    """

    def __init__(self):
        self.workflow_definitions: Dict[str, WorkflowDefinition] = {}
        self.transition_rules: Dict[str, List[TransitionRule]] = {}

    def define_workflow(self, name: str, definition: WorkflowDefinition):
        """워크플로우 정의"""
        self.workflow_definitions[name] = definition

        # 전이 규칙 설정
        for state in definition.states:
            self.transition_rules[state.name] = state.transitions

    async def handle_state_change(
        self,
        workflow_id: str,
        current_state: str,
        event: Event
    ) -> Optional[str]:
        """상태 변경 처리 및 다음 상태 결정"""

        rules = self.transition_rules.get(current_state, [])

        for rule in rules:
            if await self._evaluate_condition(rule.condition, event):
                # 다음 상태로 전이
                next_state = rule.target_state
                next_agent = rule.target_agent

                # 다음 에이전트에게 제어권 전달
                await self._delegate_to_agent(
                    next_agent,
                    workflow_id,
                    next_state,
                    event.payload
                )

                return next_state

        return None

# 워크플로우 정의 예시
code_review_workflow = WorkflowDefinition(
    name="code_review",
    states=[
        State(
            name="code_generated",
            transitions=[
                TransitionRule(
                    condition="always",
                    target_state="under_review",
                    target_agent="reviewer"
                )
            ]
        ),
        State(
            name="under_review",
            transitions=[
                TransitionRule(
                    condition="review.approved == true",
                    target_state="validation",
                    target_agent="validator"
                ),
                TransitionRule(
                    condition="review.approved == false",
                    target_state="revision_needed",
                    target_agent="coder"
                )
            ]
        ),
        State(
            name="validation",
            transitions=[
                TransitionRule(
                    condition="validation.passed == true",
                    target_state="completed",
                    target_agent="orchestrator"
                ),
                TransitionRule(
                    condition="validation.passed == false",
                    target_state="code_generated",
                    target_agent="coder"
                )
            ]
        )
    ]
)
```

## 메시지 형식

### 표준 메시지 스키마

```typescript
interface AgentMessage {
  // 메타데이터
  meta: {
    messageId: string;
    correlationId: string;
    causationId: string;
    timestamp: string;
    version: string;
  };

  // 라우팅 정보
  routing: {
    source: {
      agentId: string;
      agentType: AgentType;
    };
    destination: {
      agentId?: string;
      agentType?: AgentType;
      broadcast?: boolean;
    };
    replyTo?: string;
  };

  // 페이로드
  payload: {
    type: MessageType;
    action: string;
    data: unknown;
    context?: ExecutionContext;
  };

  // 보안
  security: {
    signature?: string;
    permissions: string[];
    sensitiveFields?: string[];
  };
}
```

### 메시지 직렬화

```python
class MessageSerializer:
    def serialize(self, message: AgentMessage) -> bytes:
        """메시지를 바이트로 직렬화"""

        # 민감한 필드 마스킹
        sanitized = self._sanitize_sensitive_fields(message)

        # JSON 직렬화
        json_str = json.dumps(sanitized, cls=AgentMessageEncoder)

        # 압축 (선택적)
        if len(json_str) > 1024:
            return gzip.compress(json_str.encode())

        return json_str.encode()

    def deserialize(self, data: bytes) -> AgentMessage:
        """바이트를 메시지로 역직렬화"""

        # 압축 해제
        try:
            json_str = gzip.decompress(data).decode()
        except gzip.BadGzipFile:
            json_str = data.decode()

        # JSON 파싱
        message_dict = json.loads(json_str)

        # 검증
        self._validate_schema(message_dict)

        return AgentMessage(**message_dict)
```

## 에러 처리 및 재시도

### 통신 에러 처리

```python
class CommunicationErrorHandler:
    def __init__(self):
        self.retry_config = RetryConfig(
            max_retries=3,
            initial_delay=1.0,
            max_delay=30.0,
            exponential_base=2.0
        )

    async def with_retry(
        self,
        operation: Callable[[], Awaitable[T]],
        error_types: Tuple[Type[Exception], ...] = (CommunicationError,)
    ) -> T:
        """재시도 로직이 포함된 통신"""

        last_error = None

        for attempt in range(self.retry_config.max_retries):
            try:
                return await operation()

            except error_types as e:
                last_error = e
                delay = self._calculate_delay(attempt)

                logger.warning(
                    f"Communication failed (attempt {attempt + 1}), "
                    f"retrying in {delay}s: {e}"
                )

                await asyncio.sleep(delay)

        raise CommunicationError(
            f"All {self.retry_config.max_retries} attempts failed"
        ) from last_error

    def _calculate_delay(self, attempt: int) -> float:
        """지수 백오프 딜레이 계산"""
        delay = self.retry_config.initial_delay * (
            self.retry_config.exponential_base ** attempt
        )
        return min(delay, self.retry_config.max_delay)
```

### Dead Letter Queue

```python
class DeadLetterQueue:
    """처리 실패한 메시지 관리"""

    def __init__(self):
        self.queue: asyncio.Queue = asyncio.Queue()
        self.storage: List[FailedMessage] = []

    async def add(
        self,
        message: AgentMessage,
        error: Exception,
        attempts: int
    ) -> None:
        """실패한 메시지 추가"""

        failed_message = FailedMessage(
            original_message=message,
            error=str(error),
            error_type=type(error).__name__,
            failed_at=datetime.utcnow(),
            attempts=attempts
        )

        self.storage.append(failed_message)

        # 알림 발송
        await self._notify_failure(failed_message)

    async def retry_all(self) -> RetryResult:
        """모든 실패 메시지 재처리 시도"""

        results = {"success": 0, "failed": 0}

        for failed_message in self.storage:
            try:
                await self._retry_message(failed_message)
                results["success"] += 1
                self.storage.remove(failed_message)
            except Exception:
                results["failed"] += 1

        return RetryResult(**results)
```
