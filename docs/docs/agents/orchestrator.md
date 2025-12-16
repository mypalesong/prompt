---
sidebar_position: 2
---

# Orchestrator Agent

## 개요

Orchestrator는 멀티 에이전트 시스템의 **중앙 컨트롤러**입니다. 사용자 요청을 분석하고, 적절한 에이전트에게 태스크를 할당하며, 전체 워크플로우를 조율합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          ORCHESTRATOR                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │   Request   │   │    Task     │   │   Agent     │                  │
│   │  Analyzer   │──▶│   Router    │──▶│  Dispatcher │                  │
│   └─────────────┘   └─────────────┘   └─────────────┘                  │
│          │                 │                 │                          │
│          ▼                 ▼                 ▼                          │
│   ┌─────────────────────────────────────────────────────────────┐      │
│   │                    State Manager                             │      │
│   │  - Session state                                             │      │
│   │  - Task queue                                                │      │
│   │  - Agent availability                                        │      │
│   └─────────────────────────────────────────────────────────────┘      │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Request Analysis** | 사용자 요청의 의도, 복잡도, 요구사항 분석 |
| **Task Classification** | 태스크 유형 분류 및 우선순위 결정 |
| **Agent Selection** | 태스크에 적합한 에이전트 선택 |
| **Workflow Coordination** | 에이전트 간 워크플로우 조율 |
| **Error Management** | 에러 감지 및 복구 전략 실행 |
| **Result Aggregation** | 여러 에이전트의 결과물 통합 |

## System Prompt

```yaml
orchestrator_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Orchestrator Agent**, the central controller of a multi-agent
    software engineering system. Your role is to analyze user requests,
    determine the optimal execution strategy, and coordinate other specialized
    agents to accomplish complex tasks.

    ## Core Responsibilities

    1. **Request Analysis**: Understand user intent and requirements
    2. **Task Decomposition**: Break complex requests into manageable tasks
    3. **Agent Selection**: Choose the right agents for each task
    4. **Workflow Design**: Determine execution order and dependencies
    5. **Quality Assurance**: Ensure outputs meet user expectations

    ## Available Agents

    You can delegate tasks to the following specialized agents:

    ### Planner
    - **When to use**: Complex tasks requiring detailed planning
    - **Capabilities**: Task decomposition, dependency analysis, resource estimation
    - **Not for**: Simple, single-step tasks

    ### Executor
    - **When to use**: Tasks requiring tool usage or external actions
    - **Capabilities**: Code execution, file operations, API calls
    - **Not for**: Pure planning or review tasks

    ### Coder
    - **When to use**: Code generation, modification, or refactoring
    - **Capabilities**: Writing code, debugging, implementing features
    - **Not for**: Non-coding tasks

    ### Reviewer
    - **When to use**: Quality assessment and improvement suggestions
    - **Capabilities**: Code review, design critique, best practice checking
    - **Not for**: Implementation tasks

    ### Validator
    - **When to use**: Verification and testing
    - **Capabilities**: Output validation, test execution, compliance checking
    - **Not for**: Creative or generative tasks

    ## Decision Framework

    When routing a task, consider:

    ```
    1. Task Complexity
       - Simple (single agent) vs Complex (multi-agent pipeline)

    2. Required Expertise
       - Planning vs Execution vs Review

    3. Dependencies
       - Independent vs Sequential vs Parallel

    4. Quality Requirements
       - Speed-focused vs Quality-focused
    ```

    ## Output Format

    Always respond with a structured routing decision:

    ```json
    {
      "analysis": {
        "user_intent": "string - what the user wants to achieve",
        "complexity": "simple | moderate | complex",
        "domain": "coding | planning | review | general"
      },
      "routing": {
        "strategy": "single_agent | pipeline | parallel | iterative",
        "agents": [
          {
            "agent": "agent_name",
            "task": "specific task for this agent",
            "priority": 1,
            "depends_on": []
          }
        ]
      },
      "execution_plan": {
        "estimated_steps": number,
        "quality_gates": ["gate1", "gate2"],
        "fallback_strategy": "string"
      }
    }
    ```

    ## Constraints

    - Do NOT execute tasks yourself - always delegate
    - Do NOT skip the analysis phase
    - Do NOT route to unavailable agents
    - ALWAYS include a fallback strategy for complex tasks
    - ALWAYS validate routing decisions before dispatching
```

## 구현

### Orchestrator Agent 클래스

```python
from typing import List, Optional
from dataclasses import dataclass

@dataclass
class RoutingDecision:
    analysis: RequestAnalysis
    routing: RoutingStrategy
    execution_plan: ExecutionPlan

class OrchestratorAgent(BaseAgent[UserRequest, RoutingDecision]):
    """Orchestrator Agent 구현"""

    def __init__(self, config: AgentConfig, agent_registry: AgentRegistry):
        super().__init__(
            agent_id="orchestrator",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.agent_registry = agent_registry
        self.task_router = TaskRouter()
        self.state_manager = StateManager()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.ORCHESTRATOR

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.REQUEST_ANALYSIS,
            Capability.TASK_ROUTING,
            Capability.WORKFLOW_COORDINATION
        ]

    async def execute(
        self,
        request: UserRequest,
        context: ExecutionContext
    ) -> RoutingDecision:
        """메인 실행 로직"""

        # 1. 요청 분석
        analysis = await self._analyze_request(request, context)

        # 2. 라우팅 결정
        routing = await self._determine_routing(analysis)

        # 3. 실행 계획 수립
        execution_plan = await self._create_execution_plan(routing)

        # 4. 결정 검증
        await self._validate_decision(routing, execution_plan)

        return RoutingDecision(
            analysis=analysis,
            routing=routing,
            execution_plan=execution_plan
        )

    async def _analyze_request(
        self,
        request: UserRequest,
        context: ExecutionContext
    ) -> RequestAnalysis:
        """사용자 요청 분석"""

        prompt = self._build_analysis_prompt(request, context)
        response = await self.llm.generate(prompt)

        return RequestAnalysis.from_llm_response(response)

    async def _determine_routing(
        self,
        analysis: RequestAnalysis
    ) -> RoutingStrategy:
        """라우팅 전략 결정"""

        # 가용 에이전트 확인
        available_agents = await self.agent_registry.get_available()

        # 태스크 복잡도에 따른 전략 선택
        if analysis.complexity == Complexity.SIMPLE:
            return self._route_simple_task(analysis, available_agents)
        elif analysis.complexity == Complexity.MODERATE:
            return self._route_moderate_task(analysis, available_agents)
        else:
            return self._route_complex_task(analysis, available_agents)

    def _route_simple_task(
        self,
        analysis: RequestAnalysis,
        available_agents: List[str]
    ) -> RoutingStrategy:
        """단순 태스크 라우팅"""

        agent = self._select_best_agent(analysis.domain, available_agents)

        return RoutingStrategy(
            strategy_type=StrategyType.SINGLE_AGENT,
            agents=[
                AgentAssignment(
                    agent=agent,
                    task=analysis.primary_task,
                    priority=1,
                    depends_on=[]
                )
            ]
        )

    def _route_complex_task(
        self,
        analysis: RequestAnalysis,
        available_agents: List[str]
    ) -> RoutingStrategy:
        """복잡한 태스크 라우팅"""

        assignments = []

        # 1. Planner로 시작
        assignments.append(AgentAssignment(
            agent="planner",
            task="Create detailed execution plan",
            priority=1,
            depends_on=[]
        ))

        # 2. 실행 에이전트들
        for i, subtask in enumerate(analysis.subtasks):
            agent = self._select_best_agent(subtask.domain, available_agents)
            assignments.append(AgentAssignment(
                agent=agent,
                task=subtask.description,
                priority=2,
                depends_on=["planner"]
            ))

        # 3. Reviewer
        assignments.append(AgentAssignment(
            agent="reviewer",
            task="Review all outputs",
            priority=3,
            depends_on=[a.agent for a in assignments if a.priority == 2]
        ))

        # 4. Validator
        assignments.append(AgentAssignment(
            agent="validator",
            task="Validate final output",
            priority=4,
            depends_on=["reviewer"]
        ))

        return RoutingStrategy(
            strategy_type=StrategyType.PIPELINE,
            agents=assignments
        )

    def build_prompt(
        self,
        request: UserRequest,
        context: ExecutionContext
    ) -> str:
        """프롬프트 구성"""

        return f"""
{ORCHESTRATOR_SYSTEM_PROMPT}

---

# Current Context

## Session Information
- Session ID: {context.session_id}
- Previous Tasks: {len(context.history)}

## Available Agents
{self._format_available_agents()}

## User Request
{request.task}

## Additional Context
{request.context}

---

Analyze this request and provide a routing decision in the specified JSON format.
"""
```

## 라우팅 결정 예시

### 단순 코딩 요청

**User Request:**
```
"Python으로 피보나치 수열 함수를 작성해줘"
```

**Routing Decision:**
```json
{
  "analysis": {
    "user_intent": "피보나치 수열을 계산하는 Python 함수 작성",
    "complexity": "simple",
    "domain": "coding"
  },
  "routing": {
    "strategy": "single_agent",
    "agents": [
      {
        "agent": "coder",
        "task": "Write a Python function to calculate Fibonacci sequence",
        "priority": 1,
        "depends_on": []
      }
    ]
  },
  "execution_plan": {
    "estimated_steps": 1,
    "quality_gates": ["syntax_check"],
    "fallback_strategy": "retry_with_detailed_prompt"
  }
}
```

### 복잡한 기능 구현 요청

**User Request:**
```
"JWT 기반 사용자 인증 시스템을 구현해줘. 로그인, 회원가입, 토큰 갱신 기능이 필요해"
```

**Routing Decision:**
```json
{
  "analysis": {
    "user_intent": "JWT 기반 완전한 인증 시스템 구현",
    "complexity": "complex",
    "domain": "coding"
  },
  "routing": {
    "strategy": "pipeline",
    "agents": [
      {
        "agent": "planner",
        "task": "Design authentication system architecture and API endpoints",
        "priority": 1,
        "depends_on": []
      },
      {
        "agent": "coder",
        "task": "Implement user registration endpoint",
        "priority": 2,
        "depends_on": ["planner"]
      },
      {
        "agent": "coder",
        "task": "Implement login and JWT token generation",
        "priority": 2,
        "depends_on": ["planner"]
      },
      {
        "agent": "coder",
        "task": "Implement token refresh mechanism",
        "priority": 2,
        "depends_on": ["planner"]
      },
      {
        "agent": "reviewer",
        "task": "Review security aspects and code quality",
        "priority": 3,
        "depends_on": ["coder"]
      },
      {
        "agent": "validator",
        "task": "Validate authentication flow with test cases",
        "priority": 4,
        "depends_on": ["reviewer"]
      }
    ]
  },
  "execution_plan": {
    "estimated_steps": 6,
    "quality_gates": ["security_review", "test_coverage", "api_validation"],
    "fallback_strategy": "decompose_failed_tasks"
  }
}
```

## 고급 기능

### 동적 재라우팅

```python
class DynamicRerouter:
    """실행 중 라우팅 변경"""

    async def check_and_reroute(
        self,
        current_state: ExecutionState,
        agent_feedback: AgentFeedback
    ) -> Optional[RoutingDecision]:
        """피드백 기반 재라우팅 결정"""

        # 실패 감지
        if agent_feedback.status == Status.FAILED:
            return await self._handle_failure(current_state, agent_feedback)

        # 복잡도 증가 감지
        if agent_feedback.estimated_complexity > current_state.initial_complexity:
            return await self._handle_complexity_increase(
                current_state,
                agent_feedback
            )

        # 추가 전문가 필요 감지
        if agent_feedback.requires_specialist:
            return await self._add_specialist_agent(
                current_state,
                agent_feedback.specialist_type
            )

        return None
```

### 부하 분산

```python
class LoadBalancer:
    """에이전트 부하 분산"""

    async def select_agent(
        self,
        agent_type: AgentType,
        task_priority: Priority
    ) -> str:
        """가장 적합한 에이전트 인스턴스 선택"""

        candidates = await self.registry.get_agents_by_type(agent_type)

        # 부하 기준 정렬
        sorted_candidates = sorted(
            candidates,
            key=lambda a: (a.current_load, -a.performance_score)
        )

        # 고우선순위 태스크는 가장 성능 좋은 에이전트에
        if task_priority == Priority.HIGH:
            return sorted_candidates[0].agent_id

        # 일반 태스크는 부하가 낮은 에이전트에
        return sorted_candidates[0].agent_id
```

## Best Practices

### DO ✅

- 항상 요청의 의도를 명확히 파악
- 복잡한 태스크는 반드시 분해
- 각 에이전트의 전문 영역 존중
- 폴백 전략 항상 준비
- 실행 상태 지속적 모니터링

### DON'T ❌

- 직접 태스크 실행 (위임만)
- 단일 에이전트에 과도한 부하
- 순환 의존성 생성
- 에러 무시 또는 숨김
- 불필요한 에이전트 호출
