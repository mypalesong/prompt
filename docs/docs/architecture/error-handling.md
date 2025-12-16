---
sidebar_position: 5
---

# Error Handling

## 에러 처리 아키텍처

### 에러 분류 체계

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         ERROR TAXONOMY                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    SYSTEM ERRORS (Recoverable)                   │   │
│  │  - Network timeout                                               │   │
│  │  - Rate limiting                                                 │   │
│  │  - Resource exhaustion                                           │   │
│  │  → Strategy: Retry with backoff                                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                     LLM ERRORS (Partially Recoverable)           │   │
│  │  - Invalid output format                                         │   │
│  │  - Context length exceeded                                       │   │
│  │  - Content policy violation                                      │   │
│  │  → Strategy: Retry with modified prompt / fallback model         │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    AGENT ERRORS (Task-specific)                  │   │
│  │  - Task execution failure                                        │   │
│  │  - Validation failure                                            │   │
│  │  - Inter-agent communication failure                             │   │
│  │  → Strategy: Rollback / Alternative agent / Human escalation     │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                   BUSINESS ERRORS (Non-recoverable)              │   │
│  │  - Invalid user request                                          │   │
│  │  - Permission denied                                             │   │
│  │  - Resource not found                                            │   │
│  │  → Strategy: Return error to user with guidance                  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 에러 모델 정의

### 에러 클래스 계층

```python
from enum import Enum
from typing import Optional, Dict, Any
from dataclasses import dataclass

class ErrorSeverity(Enum):
    LOW = "low"           # 로깅만, 계속 진행
    MEDIUM = "medium"     # 재시도 필요
    HIGH = "high"         # 즉시 처리 필요
    CRITICAL = "critical" # 시스템 중단 수준

class ErrorCategory(Enum):
    SYSTEM = "system"
    LLM = "llm"
    AGENT = "agent"
    BUSINESS = "business"
    SECURITY = "security"

@dataclass
class AgentError(Exception):
    """에이전트 에러 기본 클래스"""

    error_code: str
    message: str
    category: ErrorCategory
    severity: ErrorSeverity
    context: Dict[str, Any]
    recoverable: bool
    suggested_action: Optional[str] = None
    original_error: Optional[Exception] = None

    def __str__(self) -> str:
        return f"[{self.error_code}] {self.message}"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "error_code": self.error_code,
            "message": self.message,
            "category": self.category.value,
            "severity": self.severity.value,
            "context": self.context,
            "recoverable": self.recoverable,
            "suggested_action": self.suggested_action
        }

# 구체적 에러 클래스들
class LLMTimeoutError(AgentError):
    def __init__(self, model: str, timeout: int, **kwargs):
        super().__init__(
            error_code="LLM_TIMEOUT",
            message=f"LLM request to {model} timed out after {timeout}ms",
            category=ErrorCategory.LLM,
            severity=ErrorSeverity.MEDIUM,
            recoverable=True,
            suggested_action="Retry with increased timeout or fallback model",
            **kwargs
        )

class InvalidOutputFormatError(AgentError):
    def __init__(self, expected: str, received: str, **kwargs):
        super().__init__(
            error_code="INVALID_OUTPUT_FORMAT",
            message=f"Expected {expected} format but received {received}",
            category=ErrorCategory.LLM,
            severity=ErrorSeverity.MEDIUM,
            recoverable=True,
            suggested_action="Retry with format enforcement prompt",
            **kwargs
        )

class TaskExecutionError(AgentError):
    def __init__(self, task_id: str, agent_id: str, reason: str, **kwargs):
        super().__init__(
            error_code="TASK_EXECUTION_FAILED",
            message=f"Task {task_id} failed on agent {agent_id}: {reason}",
            category=ErrorCategory.AGENT,
            severity=ErrorSeverity.HIGH,
            recoverable=True,
            suggested_action="Rollback and retry or escalate to alternative agent",
            **kwargs
        )

class SecurityViolationError(AgentError):
    def __init__(self, violation_type: str, details: str, **kwargs):
        super().__init__(
            error_code="SECURITY_VIOLATION",
            message=f"Security violation detected: {violation_type}",
            category=ErrorCategory.SECURITY,
            severity=ErrorSeverity.CRITICAL,
            recoverable=False,
            suggested_action="Terminate session and log for audit",
            context={"details": details},
            **kwargs
        )
```

## 에러 처리 전략

### 1. Retry Strategy

```python
from dataclasses import dataclass
from typing import Callable, Awaitable, TypeVar, List
import asyncio
import random

T = TypeVar('T')

@dataclass
class RetryConfig:
    max_attempts: int = 3
    initial_delay: float = 1.0
    max_delay: float = 60.0
    exponential_base: float = 2.0
    jitter: bool = True
    retryable_errors: List[type] = None

class RetryHandler:
    def __init__(self, config: RetryConfig):
        self.config = config

    async def execute_with_retry(
        self,
        operation: Callable[[], Awaitable[T]],
        on_retry: Optional[Callable[[int, Exception], Awaitable[None]]] = None
    ) -> T:
        """재시도 로직이 포함된 작업 실행"""

        last_error = None

        for attempt in range(1, self.config.max_attempts + 1):
            try:
                return await operation()

            except Exception as e:
                last_error = e

                # 재시도 가능한 에러인지 확인
                if not self._is_retryable(e):
                    raise

                # 마지막 시도면 예외 발생
                if attempt == self.config.max_attempts:
                    raise

                # 대기 시간 계산
                delay = self._calculate_delay(attempt)

                # 재시도 콜백
                if on_retry:
                    await on_retry(attempt, e)

                logger.warning(
                    f"Attempt {attempt} failed: {e}. "
                    f"Retrying in {delay:.2f}s..."
                )

                await asyncio.sleep(delay)

        raise last_error

    def _is_retryable(self, error: Exception) -> bool:
        """에러가 재시도 가능한지 확인"""
        if self.config.retryable_errors:
            return isinstance(error, tuple(self.config.retryable_errors))

        # AgentError의 경우 recoverable 플래그 확인
        if isinstance(error, AgentError):
            return error.recoverable

        # 기본적으로 시스템 에러는 재시도 가능
        return isinstance(error, (
            TimeoutError,
            ConnectionError,
            asyncio.TimeoutError
        ))

    def _calculate_delay(self, attempt: int) -> float:
        """지수 백오프 + 지터"""
        delay = self.config.initial_delay * (
            self.config.exponential_base ** (attempt - 1)
        )
        delay = min(delay, self.config.max_delay)

        if self.config.jitter:
            delay *= (0.5 + random.random())

        return delay
```

### 2. Circuit Breaker Pattern

```python
from enum import Enum
from datetime import datetime, timedelta

class CircuitState(Enum):
    CLOSED = "closed"     # 정상 동작
    OPEN = "open"         # 차단됨
    HALF_OPEN = "half_open"  # 테스트 중

class CircuitBreaker:
    """서킷 브레이커 패턴 구현"""

    def __init__(
        self,
        failure_threshold: int = 5,
        recovery_timeout: int = 30,
        success_threshold: int = 3
    ):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.success_threshold = success_threshold

        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.success_count = 0
        self.last_failure_time: Optional[datetime] = None

    async def execute(
        self,
        operation: Callable[[], Awaitable[T]]
    ) -> T:
        """서킷 브레이커를 통한 작업 실행"""

        # 상태 확인 및 업데이트
        self._check_state()

        if self.state == CircuitState.OPEN:
            raise CircuitOpenError(
                "Circuit is open, request blocked"
            )

        try:
            result = await operation()
            self._on_success()
            return result

        except Exception as e:
            self._on_failure()
            raise

    def _check_state(self) -> None:
        """현재 상태 확인 및 전이"""
        if self.state == CircuitState.OPEN:
            if self._should_attempt_reset():
                self.state = CircuitState.HALF_OPEN
                self.success_count = 0

    def _should_attempt_reset(self) -> bool:
        """리셋 시도 여부 확인"""
        if self.last_failure_time is None:
            return False

        elapsed = datetime.utcnow() - self.last_failure_time
        return elapsed > timedelta(seconds=self.recovery_timeout)

    def _on_success(self) -> None:
        """성공시 처리"""
        if self.state == CircuitState.HALF_OPEN:
            self.success_count += 1
            if self.success_count >= self.success_threshold:
                self.state = CircuitState.CLOSED
                self.failure_count = 0
        else:
            self.failure_count = 0

    def _on_failure(self) -> None:
        """실패시 처리"""
        self.failure_count += 1
        self.last_failure_time = datetime.utcnow()

        if self.state == CircuitState.HALF_OPEN:
            self.state = CircuitState.OPEN
        elif self.failure_count >= self.failure_threshold:
            self.state = CircuitState.OPEN
```

### 3. Fallback Strategy

```python
class FallbackHandler:
    """폴백 전략 처리"""

    def __init__(self):
        self.fallback_chain: List[Callable] = []

    def add_fallback(self, fallback: Callable) -> 'FallbackHandler':
        """폴백 체인에 핸들러 추가"""
        self.fallback_chain.append(fallback)
        return self

    async def execute_with_fallback(
        self,
        primary: Callable[[], Awaitable[T]]
    ) -> T:
        """폴백 체인을 통한 실행"""

        # 1. 기본 작업 시도
        try:
            return await primary()
        except Exception as primary_error:
            logger.warning(f"Primary operation failed: {primary_error}")

        # 2. 폴백 체인 순회
        for i, fallback in enumerate(self.fallback_chain):
            try:
                logger.info(f"Trying fallback {i + 1}/{len(self.fallback_chain)}")
                return await fallback()
            except Exception as fallback_error:
                logger.warning(f"Fallback {i + 1} failed: {fallback_error}")
                continue

        # 3. 모든 폴백 실패
        raise AllFallbacksFailedError(
            "All fallback options exhausted"
        )

# 사용 예시
fallback_handler = FallbackHandler()
fallback_handler \
    .add_fallback(lambda: use_alternative_model("claude-3-haiku")) \
    .add_fallback(lambda: use_cached_response()) \
    .add_fallback(lambda: return_graceful_degradation())

result = await fallback_handler.execute_with_fallback(
    primary=lambda: call_primary_model()
)
```

## 에러 복구 워크플로우

### 복구 결정 트리

```python
class ErrorRecoveryManager:
    """에러 복구 관리자"""

    def __init__(self):
        self.retry_handler = RetryHandler(RetryConfig())
        self.circuit_breakers: Dict[str, CircuitBreaker] = {}
        self.fallback_handler = FallbackHandler()

    async def handle_error(
        self,
        error: AgentError,
        context: ErrorContext
    ) -> RecoveryResult:
        """에러에 대한 복구 전략 결정 및 실행"""

        # 1. 에러 심각도에 따른 분기
        if error.severity == ErrorSeverity.CRITICAL:
            return await self._handle_critical_error(error, context)

        if error.severity == ErrorSeverity.HIGH:
            return await self._handle_high_severity_error(error, context)

        # 2. 에러 카테고리에 따른 처리
        handler = self._get_handler_for_category(error.category)
        return await handler(error, context)

    async def _handle_critical_error(
        self,
        error: AgentError,
        context: ErrorContext
    ) -> RecoveryResult:
        """치명적 에러 처리"""

        # 세션 중단
        await context.session.terminate(reason=str(error))

        # 알림 발송
        await self._send_alert(error, AlertLevel.CRITICAL)

        # 감사 로그
        await self._audit_log(error, context)

        return RecoveryResult(
            success=False,
            action_taken="session_terminated",
            requires_human_intervention=True
        )

    async def _handle_high_severity_error(
        self,
        error: AgentError,
        context: ErrorContext
    ) -> RecoveryResult:
        """높은 심각도 에러 처리"""

        # 체크포인트로 롤백 시도
        if context.has_checkpoint:
            await context.rollback_to_last_checkpoint()

            return RecoveryResult(
                success=True,
                action_taken="rollback_to_checkpoint",
                resumed_from=context.last_checkpoint_id
            )

        # 대체 에이전트로 전환
        if await self._can_use_alternative_agent(context):
            result = await self._delegate_to_alternative(error, context)
            return result

        # 휴먼 에스컬레이션
        return await self._escalate_to_human(error, context)

    def _get_handler_for_category(
        self,
        category: ErrorCategory
    ) -> Callable:
        """카테고리별 핸들러 반환"""

        handlers = {
            ErrorCategory.SYSTEM: self._handle_system_error,
            ErrorCategory.LLM: self._handle_llm_error,
            ErrorCategory.AGENT: self._handle_agent_error,
            ErrorCategory.BUSINESS: self._handle_business_error,
        }

        return handlers.get(category, self._handle_unknown_error)

    async def _handle_llm_error(
        self,
        error: AgentError,
        context: ErrorContext
    ) -> RecoveryResult:
        """LLM 에러 처리"""

        if error.error_code == "LLM_TIMEOUT":
            # 타임아웃 증가 후 재시도
            return await self._retry_with_increased_timeout(context)

        if error.error_code == "INVALID_OUTPUT_FORMAT":
            # 포맷 강제 프롬프트로 재시도
            return await self._retry_with_format_enforcement(context)

        if error.error_code == "CONTEXT_LENGTH_EXCEEDED":
            # 컨텍스트 압축 후 재시도
            return await self._retry_with_compressed_context(context)

        # 폴백 모델 사용
        return await self._use_fallback_model(context)
```

## 에러 프롬프트 처리

### 에러 발생시 프롬프트 수정

```yaml
error_recovery_prompts:
  format_enforcement:
    template: |
      # CRITICAL: Output Format Correction Required

      Your previous response did not match the required format.

      ## Previous Response
      ```
      [previous_output]
      ```

      ## Required Format
      ```[format_type]
      [required_schema]
      ```

      ## Instructions
      - Respond ONLY with valid [format_type]
      - Do NOT include any text before or after the [format_type] block
      - Ensure all required fields are present
      - Validate your response against the schema before submitting

      Please regenerate your response in the correct format.

  context_compression:
    template: |
      # Context Summary (Compressed)

      Due to context length constraints, the following is a summarized version
      of the original context. Focus on the key information provided.

      ## Summary
      [compressed_context]

      ## Key Points
      [#each key_points]
      - [this]
      [/each]

      ## Original Task
      [original_task]

      Please proceed with the task using this summarized context.

  retry_with_hints:
    template: |
      # Retry Request with Additional Guidance

      Your previous attempt encountered an error. Please try again with
      the following guidance:

      ## Error Information
      - Type: [error_type]
      - Message: [error_message]

      ## Guidance for Retry
      [#each hints]
      [@index]. [this]
      [/each]

      ## Modified Instructions
      [modified_instructions]

      Please attempt the task again following the guidance above.
```

### 에러 핸들링 프롬프트 주입

```python
class ErrorPromptInjector:
    """에러 발생시 프롬프트 수정"""

    def __init__(self, template_engine: TemplateEngine):
        self.template_engine = template_engine

    def inject_error_context(
        self,
        original_prompt: str,
        error: AgentError,
        recovery_hints: List[str]
    ) -> str:
        """에러 컨텍스트를 프롬프트에 주입"""

        error_section = self.template_engine.render(
            "error_recovery_prompts.retry_with_hints",
            {
                "error_type": error.error_code,
                "error_message": error.message,
                "hints": recovery_hints,
                "modified_instructions": self._generate_modified_instructions(error)
            }
        )

        return f"{original_prompt}\n\n---\n\n{error_section}"

    def enforce_output_format(
        self,
        original_prompt: str,
        expected_format: str,
        schema: Dict[str, Any],
        previous_output: str
    ) -> str:
        """출력 포맷 강제"""

        format_section = self.template_engine.render(
            "error_recovery_prompts.format_enforcement",
            {
                "previous_output": previous_output,
                "format_type": expected_format,
                "required_schema": json.dumps(schema, indent=2)
            }
        )

        return f"{original_prompt}\n\n---\n\n{format_section}"
```

## 모니터링 및 알림

### 에러 메트릭 수집

```python
class ErrorMetricsCollector:
    """에러 메트릭 수집 및 분석"""

    def __init__(self, metrics_backend: MetricsBackend):
        self.metrics = metrics_backend
        self.error_counts: Dict[str, int] = defaultdict(int)
        self.error_rates: Dict[str, float] = {}

    def record_error(self, error: AgentError) -> None:
        """에러 기록"""

        # 카운터 증가
        self.error_counts[error.error_code] += 1

        # 메트릭 발행
        self.metrics.increment(
            "agent.errors.total",
            tags={
                "error_code": error.error_code,
                "category": error.category.value,
                "severity": error.severity.value,
                "recoverable": str(error.recoverable)
            }
        )

        # 히스토그램 (에러 심각도 분포)
        self.metrics.histogram(
            "agent.errors.severity",
            self._severity_to_value(error.severity),
            tags={"category": error.category.value}
        )

    def get_error_rate(
        self,
        error_code: str,
        window_minutes: int = 5
    ) -> float:
        """에러율 계산"""
        # 최근 N분간의 에러율
        return self.metrics.query(
            f"rate(agent.errors.total[error_code='{error_code}'][{window_minutes}m])"
        )

    def check_thresholds(self) -> List[AlertCondition]:
        """임계치 확인 및 알림 조건 반환"""

        alerts = []

        # 전체 에러율 확인
        total_error_rate = self.get_error_rate("*")
        if total_error_rate > 0.05:  # 5% 초과
            alerts.append(AlertCondition(
                level=AlertLevel.WARNING,
                message=f"High error rate: {total_error_rate:.2%}"
            ))

        # 치명적 에러 확인
        critical_count = self.error_counts.get("CRITICAL", 0)
        if critical_count > 0:
            alerts.append(AlertCondition(
                level=AlertLevel.CRITICAL,
                message=f"Critical errors detected: {critical_count}"
            ))

        return alerts
```
