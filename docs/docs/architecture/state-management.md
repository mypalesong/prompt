---
sidebar_position: 4
---

# State Management

## 상태 관리 아키텍처

### 상태 계층 구조

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        STATE HIERARCHY                                   │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    GLOBAL STATE (System Level)                   │   │
│  │  - Active sessions                                               │   │
│  │  - System configuration                                          │   │
│  │  - Resource allocation                                           │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                │                                        │
│                                ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                   SESSION STATE (Workflow Level)                 │   │
│  │  - Task queue                                                    │   │
│  │  - Execution history                                             │   │
│  │  - Inter-agent communication logs                                │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                │                                        │
│                                ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    AGENT STATE (Agent Level)                     │   │
│  │  - Current task                                                  │   │
│  │  - Working memory                                                │   │
│  │  - Local context                                                 │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                │                                        │
│                                ▼                                        │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                     TASK STATE (Task Level)                      │   │
│  │  - Task progress                                                 │   │
│  │  - Intermediate results                                          │   │
│  │  - Error state                                                   │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 상태 모델 정의

### 1. Global State

```python
from pydantic import BaseModel
from typing import Dict, List, Optional
from datetime import datetime

class GlobalState(BaseModel):
    """시스템 전역 상태"""

    # 시스템 정보
    system_id: str
    version: str
    started_at: datetime

    # 리소스 상태
    resources: ResourceState
    active_sessions: Dict[str, SessionInfo]

    # 설정
    config: SystemConfig
    feature_flags: Dict[str, bool]

    # 메트릭
    metrics: SystemMetrics

class ResourceState(BaseModel):
    """리소스 할당 상태"""
    total_agents: int
    active_agents: int
    available_agents: int
    llm_quota_remaining: int
    memory_usage_mb: float
    cpu_usage_percent: float

class SystemMetrics(BaseModel):
    """시스템 메트릭"""
    total_tasks_processed: int
    average_response_time_ms: float
    success_rate: float
    error_count: int
    last_updated: datetime
```

### 2. Session State

```python
class SessionState(BaseModel):
    """세션 레벨 상태"""

    session_id: str
    user_id: str
    created_at: datetime
    last_activity: datetime
    status: SessionStatus

    # 태스크 관리
    task_queue: List[Task]
    completed_tasks: List[TaskResult]
    failed_tasks: List[FailedTask]

    # 실행 이력
    execution_history: ExecutionHistory

    # 컨텍스트
    context: SessionContext

class SessionStatus(str, Enum):
    INITIALIZING = "initializing"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETING = "completing"
    COMPLETED = "completed"
    FAILED = "failed"
    TIMEOUT = "timeout"

class ExecutionHistory(BaseModel):
    """실행 이력"""
    events: List[ExecutionEvent]
    checkpoints: List[Checkpoint]
    rollback_points: List[RollbackPoint]

    def add_event(self, event: ExecutionEvent) -> None:
        self.events.append(event)

    def create_checkpoint(self) -> Checkpoint:
        checkpoint = Checkpoint(
            checkpoint_id=generate_id(),
            timestamp=datetime.utcnow(),
            state_snapshot=self._create_snapshot()
        )
        self.checkpoints.append(checkpoint)
        return checkpoint

    def rollback_to(self, checkpoint_id: str) -> bool:
        checkpoint = next(
            (cp for cp in self.checkpoints if cp.checkpoint_id == checkpoint_id),
            None
        )
        if checkpoint:
            self._restore_from_snapshot(checkpoint.state_snapshot)
            return True
        return False
```

### 3. Agent State

```python
class AgentState(BaseModel):
    """에이전트 레벨 상태"""

    agent_id: str
    agent_type: AgentType
    status: AgentStatus

    # 현재 작업
    current_task: Optional[Task]
    task_progress: TaskProgress

    # 워킹 메모리
    working_memory: WorkingMemory

    # 로컬 컨텍스트
    local_context: AgentContext

    # 성능 메트릭
    performance: AgentPerformanceMetrics

class AgentStatus(str, Enum):
    IDLE = "idle"
    BUSY = "busy"
    WAITING = "waiting"
    ERROR = "error"
    SHUTDOWN = "shutdown"

class WorkingMemory(BaseModel):
    """에이전트 워킹 메모리"""

    # 단기 메모리 (현재 태스크 관련)
    short_term: List[MemoryItem]

    # 중기 메모리 (세션 내 학습)
    medium_term: List[MemoryItem]

    # 스크래치패드 (임시 계산/메모)
    scratchpad: Dict[str, Any]

    max_short_term_items: int = 10
    max_medium_term_items: int = 50

    def add_to_short_term(self, item: MemoryItem) -> None:
        """단기 메모리에 항목 추가"""
        self.short_term.append(item)
        if len(self.short_term) > self.max_short_term_items:
            # LRU 방식으로 오래된 항목 제거
            self.short_term = self.short_term[-self.max_short_term_items:]

    def consolidate(self) -> None:
        """단기 메모리를 중기 메모리로 통합"""
        important_items = [
            item for item in self.short_term
            if item.importance_score > 0.7
        ]
        self.medium_term.extend(important_items)
        self.short_term.clear()
```

### 4. Task State

```python
class TaskState(BaseModel):
    """태스크 레벨 상태"""

    task_id: str
    parent_task_id: Optional[str]
    created_at: datetime
    updated_at: datetime

    # 태스크 정보
    task_type: TaskType
    description: str
    priority: TaskPriority

    # 상태
    status: TaskStatus
    progress: TaskProgress

    # 결과
    intermediate_results: List[IntermediateResult]
    final_result: Optional[TaskResult]

    # 에러
    errors: List[TaskError]
    retry_count: int

class TaskStatus(str, Enum):
    PENDING = "pending"
    QUEUED = "queued"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    WAITING_FOR_REVIEW = "waiting_for_review"
    UNDER_REVIEW = "under_review"
    REVISION_NEEDED = "revision_needed"
    VALIDATING = "validating"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class TaskProgress(BaseModel):
    """태스크 진행 상태"""
    total_steps: int
    completed_steps: int
    current_step: str
    percentage: float
    estimated_remaining_time: Optional[float]  # seconds

    def update(self, step: str, completed: int) -> None:
        self.current_step = step
        self.completed_steps = completed
        self.percentage = (completed / self.total_steps) * 100
```

## 상태 저장소

### 1. In-Memory State Store

```python
class InMemoryStateStore:
    """메모리 기반 상태 저장소 (개발/테스트용)"""

    def __init__(self):
        self._store: Dict[str, Any] = {}
        self._locks: Dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
        self._subscriptions: Dict[str, List[Callable]] = defaultdict(list)

    async def get(self, key: str) -> Optional[Any]:
        return self._store.get(key)

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        async with self._locks[key]:
            old_value = self._store.get(key)
            self._store[key] = value

            # TTL 설정
            if ttl:
                asyncio.create_task(self._expire_after(key, ttl))

            # 변경 알림
            await self._notify_change(key, old_value, value)

    async def delete(self, key: str) -> bool:
        async with self._locks[key]:
            if key in self._store:
                del self._store[key]
                return True
            return False

    def subscribe(self, key_pattern: str, callback: Callable) -> str:
        subscription_id = generate_id()
        self._subscriptions[key_pattern].append({
            "id": subscription_id,
            "callback": callback
        })
        return subscription_id

    async def _notify_change(
        self,
        key: str,
        old_value: Any,
        new_value: Any
    ) -> None:
        for pattern, subscribers in self._subscriptions.items():
            if self._matches_pattern(key, pattern):
                for sub in subscribers:
                    await sub["callback"](key, old_value, new_value)
```

### 2. Distributed State Store (Redis)

```python
class RedisStateStore:
    """Redis 기반 분산 상태 저장소 (프로덕션용)"""

    def __init__(self, redis_url: str):
        self.redis = aioredis.from_url(redis_url)
        self.pubsub = self.redis.pubsub()

    async def get(self, key: str) -> Optional[Any]:
        value = await self.redis.get(key)
        if value:
            return json.loads(value)
        return None

    async def set(
        self,
        key: str,
        value: Any,
        ttl: Optional[int] = None
    ) -> None:
        serialized = json.dumps(value, cls=StateEncoder)

        if ttl:
            await self.redis.setex(key, ttl, serialized)
        else:
            await self.redis.set(key, serialized)

        # 변경 이벤트 발행
        await self.redis.publish(
            f"state_change:{key}",
            json.dumps({"key": key, "value": value})
        )

    async def get_with_lock(
        self,
        key: str,
        lock_timeout: int = 10
    ) -> Tuple[Any, Lock]:
        """락과 함께 값 조회"""
        lock = self.redis.lock(
            f"lock:{key}",
            timeout=lock_timeout
        )
        await lock.acquire()
        value = await self.get(key)
        return value, lock

    async def atomic_update(
        self,
        key: str,
        update_fn: Callable[[Any], Any]
    ) -> Any:
        """원자적 업데이트"""
        async with self.redis.pipeline(transaction=True) as pipe:
            while True:
                try:
                    # WATCH로 키 모니터링
                    await pipe.watch(key)

                    # 현재 값 조회
                    current = await pipe.get(key)
                    current_value = json.loads(current) if current else None

                    # 업데이트 적용
                    new_value = update_fn(current_value)

                    # 트랜잭션 시작
                    pipe.multi()
                    await pipe.set(key, json.dumps(new_value))

                    # 실행
                    await pipe.execute()
                    return new_value

                except aioredis.WatchError:
                    # 동시 수정 감지 - 재시도
                    continue
```

## 상태 동기화

### 분산 상태 동기화

```python
class StateSynchronizer:
    """분산 환경에서의 상태 동기화"""

    def __init__(self, state_store: StateStore):
        self.state_store = state_store
        self.local_cache: Dict[str, CacheEntry] = {}
        self.sync_interval = 5.0  # seconds

    async def start_sync(self) -> None:
        """동기화 루프 시작"""
        while True:
            await self._sync_cycle()
            await asyncio.sleep(self.sync_interval)

    async def _sync_cycle(self) -> None:
        """단일 동기화 사이클"""

        # 1. 로컬 변경사항 수집
        local_changes = self._collect_local_changes()

        # 2. 원격 상태 조회
        remote_state = await self.state_store.get_all()

        # 3. 충돌 해결
        resolved = await self._resolve_conflicts(local_changes, remote_state)

        # 4. 병합 및 적용
        await self._apply_merged_state(resolved)

    async def _resolve_conflicts(
        self,
        local: Dict[str, StateChange],
        remote: Dict[str, Any]
    ) -> Dict[str, Any]:
        """충돌 해결 전략"""

        resolved = {}

        for key, local_change in local.items():
            remote_value = remote.get(key)

            if remote_value is None:
                # 원격에 없음 - 로컬 값 사용
                resolved[key] = local_change.new_value

            elif local_change.base_version == remote_value.get("version"):
                # 버전 일치 - 로컬 값 사용
                resolved[key] = local_change.new_value

            else:
                # 충돌 - 전략에 따라 해결
                resolved[key] = await self._merge_values(
                    local_change.new_value,
                    remote_value,
                    strategy=ConflictStrategy.LAST_WRITE_WINS
                )

        return resolved
```

### 상태 변경 추적

```python
class StateChangeTracker:
    """상태 변경 추적 및 감사"""

    def __init__(self):
        self.change_log: List[StateChange] = []

    def track(
        self,
        key: str,
        old_value: Any,
        new_value: Any,
        changed_by: str
    ) -> StateChange:
        """상태 변경 기록"""

        change = StateChange(
            change_id=generate_id(),
            key=key,
            old_value=old_value,
            new_value=new_value,
            changed_by=changed_by,
            timestamp=datetime.utcnow(),
            diff=self._compute_diff(old_value, new_value)
        )

        self.change_log.append(change)
        return change

    def _compute_diff(self, old: Any, new: Any) -> Dict[str, Any]:
        """값 변경 diff 계산"""
        if isinstance(old, dict) and isinstance(new, dict):
            return {
                "added": {k: v for k, v in new.items() if k not in old},
                "removed": {k: v for k, v in old.items() if k not in new},
                "modified": {
                    k: {"from": old[k], "to": new[k]}
                    for k in old.keys() & new.keys()
                    if old[k] != new[k]
                }
            }
        return {"from": old, "to": new}

    def get_history(
        self,
        key: str,
        since: Optional[datetime] = None
    ) -> List[StateChange]:
        """키의 변경 이력 조회"""
        changes = [c for c in self.change_log if c.key == key]
        if since:
            changes = [c for c in changes if c.timestamp >= since]
        return sorted(changes, key=lambda c: c.timestamp)
```

## 상태 복구

### 체크포인트 및 복구

```python
class StateRecoveryManager:
    """상태 복구 관리"""

    def __init__(self, state_store: StateStore):
        self.state_store = state_store
        self.checkpoint_interval = 60  # seconds
        self.max_checkpoints = 10

    async def create_checkpoint(self, session_id: str) -> Checkpoint:
        """체크포인트 생성"""

        # 전체 상태 스냅샷
        session_state = await self.state_store.get(f"session:{session_id}")

        checkpoint = Checkpoint(
            checkpoint_id=generate_id(),
            session_id=session_id,
            timestamp=datetime.utcnow(),
            state_snapshot=session_state,
            metadata={
                "task_count": len(session_state.task_queue),
                "completed_count": len(session_state.completed_tasks)
            }
        )

        # 체크포인트 저장
        await self.state_store.set(
            f"checkpoint:{session_id}:{checkpoint.checkpoint_id}",
            checkpoint.dict()
        )

        # 오래된 체크포인트 정리
        await self._cleanup_old_checkpoints(session_id)

        return checkpoint

    async def restore_from_checkpoint(
        self,
        session_id: str,
        checkpoint_id: str
    ) -> bool:
        """체크포인트에서 상태 복구"""

        checkpoint = await self.state_store.get(
            f"checkpoint:{session_id}:{checkpoint_id}"
        )

        if not checkpoint:
            return False

        # 상태 복원
        await self.state_store.set(
            f"session:{session_id}",
            checkpoint["state_snapshot"]
        )

        logger.info(
            f"Restored session {session_id} from checkpoint {checkpoint_id}"
        )

        return True

    async def auto_recovery(self, session_id: str) -> Optional[Checkpoint]:
        """자동 복구 - 가장 최근 체크포인트 사용"""

        checkpoints = await self._get_all_checkpoints(session_id)

        if not checkpoints:
            return None

        # 가장 최근 체크포인트
        latest = max(checkpoints, key=lambda c: c["timestamp"])

        await self.restore_from_checkpoint(
            session_id,
            latest["checkpoint_id"]
        )

        return Checkpoint(**latest)
```
