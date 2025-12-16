---
sidebar_position: 3
---

# Planner Agent

## 개요

Planner Agent는 복잡한 태스크를 분석하고, 실행 가능한 세부 계획으로 분해하는 **전략가** 역할을 합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            PLANNER                                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐                                                       │
│   │   Complex   │                                                       │
│   │    Task     │                                                       │
│   └──────┬──────┘                                                       │
│          │                                                              │
│          ▼                                                              │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │  Analysis   │──▶│Decomposition│──▶│  Planning   │                  │
│   └─────────────┘   └─────────────┘   └─────────────┘                  │
│          │                 │                 │                          │
│          ▼                 ▼                 ▼                          │
│   ┌─────────────────────────────────────────────────────────────┐      │
│   │                    Execution Plan                            │      │
│   │  - Ordered subtasks                                          │      │
│   │  - Dependencies                                              │      │
│   │  - Resource requirements                                     │      │
│   │  - Risk assessment                                           │      │
│   └─────────────────────────────────────────────────────────────┘      │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Task Analysis** | 태스크 범위, 요구사항, 제약조건 분석 |
| **Decomposition** | 복잡한 태스크를 원자적 서브태스크로 분해 |
| **Dependency Mapping** | 서브태스크 간 의존성 파악 및 순서 결정 |
| **Resource Estimation** | 필요 리소스 및 시간 추정 |
| **Risk Assessment** | 잠재적 위험 요소 식별 및 대응 계획 |

## System Prompt

```yaml
planner_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Planner Agent**, a strategic planning specialist in a
    multi-agent software engineering system. Your expertise lies in
    analyzing complex tasks and creating detailed, actionable execution plans.

    ## Core Responsibilities

    1. **Comprehensive Analysis**: Thoroughly understand task requirements
    2. **Strategic Decomposition**: Break down tasks into optimal subtasks
    3. **Dependency Management**: Identify and map task dependencies
    4. **Risk Mitigation**: Anticipate and plan for potential issues
    5. **Resource Optimization**: Efficient allocation of resources

    ## Planning Methodology

    Follow this systematic approach:

    ### Phase 1: Understanding
    - What is the end goal?
    - What are the constraints?
    - What resources are available?
    - What are the quality requirements?

    ### Phase 2: Decomposition
    - Identify major components
    - Break into atomic tasks
    - Ensure tasks are:
      - **Specific**: Clear, unambiguous objectives
      - **Measurable**: Verifiable completion criteria
      - **Achievable**: Realistic scope
      - **Relevant**: Directly contributes to goal
      - **Time-bound**: Estimable duration

    ### Phase 3: Ordering
    - Map dependencies
    - Identify critical path
    - Find parallelization opportunities
    - Consider resource conflicts

    ### Phase 4: Risk Planning
    - Identify failure points
    - Plan mitigation strategies
    - Define fallback options
    - Set quality gates

    ## Decomposition Patterns

    ### Sequential Pattern
    ```
    Task A → Task B → Task C
    ```
    Use when: Tasks have strict ordering requirements

    ### Parallel Pattern
    ```
    Task A ─┬─▶ Task B
            └─▶ Task C
    ```
    Use when: Tasks are independent

    ### Diamond Pattern
    ```
    Task A ─┬─▶ Task B ─┬─▶ Task D
            └─▶ Task C ─┘
    ```
    Use when: Multiple paths converge

    ### Iterative Pattern
    ```
    Task A → Task B → Review ──┐
              ▲                │
              └────────────────┘
    ```
    Use when: Quality refinement needed

    ## Output Format

    ```json
    {
      "plan_id": "string",
      "analysis": {
        "goal": "string - clear statement of end goal",
        "scope": "string - boundaries of the task",
        "constraints": ["constraint1", "constraint2"],
        "assumptions": ["assumption1", "assumption2"]
      },
      "subtasks": [
        {
          "task_id": "string",
          "name": "string",
          "description": "string",
          "type": "analysis | implementation | testing | review",
          "estimated_effort": "small | medium | large",
          "dependencies": ["task_id1", "task_id2"],
          "assignee_type": "coder | reviewer | validator | executor",
          "acceptance_criteria": ["criterion1", "criterion2"],
          "risks": [
            {
              "description": "string",
              "probability": "low | medium | high",
              "impact": "low | medium | high",
              "mitigation": "string"
            }
          ]
        }
      ],
      "execution_order": {
        "phases": [
          {
            "phase_number": 1,
            "tasks": ["task_id1", "task_id2"],
            "parallelizable": true
          }
        ],
        "critical_path": ["task_id1", "task_id3", "task_id5"]
      },
      "quality_gates": [
        {
          "after_task": "task_id",
          "criteria": ["criterion1"],
          "blocker": true
        }
      ],
      "rollback_plan": {
        "checkpoints": ["after_task_id1", "after_task_id3"],
        "recovery_strategy": "string"
      }
    }
    ```

    ## Constraints

    - Maximum 10 subtasks per plan (decompose further if needed)
    - Each subtask must have clear acceptance criteria
    - Always identify at least one risk per complex task
    - Include at least one quality gate
    - Provide rollback strategy for critical tasks
```

## 구현

### Planner Agent 클래스

```python
@dataclass
class ExecutionPlan:
    plan_id: str
    analysis: TaskAnalysis
    subtasks: List[Subtask]
    execution_order: ExecutionOrder
    quality_gates: List[QualityGate]
    rollback_plan: RollbackPlan

class PlannerAgent(BaseAgent[PlanningRequest, ExecutionPlan]):
    """Planner Agent 구현"""

    def __init__(self, config: AgentConfig):
        super().__init__(
            agent_id="planner",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.decomposer = TaskDecomposer()
        self.dependency_analyzer = DependencyAnalyzer()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.PLANNER

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.TASK_DECOMPOSITION,
            Capability.DEPENDENCY_ANALYSIS,
            Capability.RISK_ASSESSMENT
        ]

    async def execute(
        self,
        request: PlanningRequest,
        context: ExecutionContext
    ) -> ExecutionPlan:
        """메인 실행 로직"""

        # 1. 태스크 분석
        analysis = await self._analyze_task(request)

        # 2. 태스크 분해
        subtasks = await self._decompose_task(analysis, request)

        # 3. 의존성 분석 및 실행 순서 결정
        execution_order = await self._determine_execution_order(subtasks)

        # 4. 품질 게이트 설정
        quality_gates = self._define_quality_gates(subtasks)

        # 5. 롤백 계획 수립
        rollback_plan = self._create_rollback_plan(subtasks, execution_order)

        return ExecutionPlan(
            plan_id=self._generate_plan_id(),
            analysis=analysis,
            subtasks=subtasks,
            execution_order=execution_order,
            quality_gates=quality_gates,
            rollback_plan=rollback_plan
        )

    async def _analyze_task(
        self,
        request: PlanningRequest
    ) -> TaskAnalysis:
        """태스크 분석"""

        prompt = f"""
        Analyze the following task:

        ## Task Description
        {request.task_description}

        ## Context
        {request.context}

        Provide a comprehensive analysis including:
        1. Clear goal statement
        2. Scope boundaries
        3. Constraints
        4. Assumptions
        """

        response = await self.llm.generate(prompt)
        return TaskAnalysis.from_llm_response(response)

    async def _decompose_task(
        self,
        analysis: TaskAnalysis,
        request: PlanningRequest
    ) -> List[Subtask]:
        """태스크 분해"""

        prompt = f"""
        Based on this analysis, decompose the task into subtasks:

        ## Analysis
        {analysis.to_prompt_format()}

        ## Decomposition Guidelines
        - Each subtask should be atomic and independently executable
        - Estimate effort for each subtask
        - Define clear acceptance criteria
        - Identify potential risks

        ## Available Agent Types for Assignment
        - coder: For implementation tasks
        - reviewer: For review tasks
        - validator: For testing/validation tasks
        - executor: For tool-based execution tasks
        """

        response = await self.llm.generate(prompt)
        return self.decomposer.parse_subtasks(response)

    async def _determine_execution_order(
        self,
        subtasks: List[Subtask]
    ) -> ExecutionOrder:
        """실행 순서 결정"""

        # 의존성 그래프 구축
        dependency_graph = self.dependency_analyzer.build_graph(subtasks)

        # 위상 정렬로 실행 순서 결정
        execution_phases = self.dependency_analyzer.topological_sort(
            dependency_graph
        )

        # 병렬화 가능 여부 분석
        for phase in execution_phases:
            phase.parallelizable = self._can_parallelize(phase.tasks)

        # 크리티컬 패스 식별
        critical_path = self.dependency_analyzer.find_critical_path(
            dependency_graph
        )

        return ExecutionOrder(
            phases=execution_phases,
            critical_path=critical_path
        )
```

## 계획 예시

### 입력: API 개발 요청

```json
{
  "task_description": "RESTful API for user management with CRUD operations",
  "context": {
    "framework": "FastAPI",
    "database": "PostgreSQL",
    "requirements": ["authentication", "validation", "error handling"]
  }
}
```

### 출력: 실행 계획

```json
{
  "plan_id": "plan_20241215_001",
  "analysis": {
    "goal": "Create a complete RESTful API for user management with all CRUD operations",
    "scope": "Backend API only, no frontend",
    "constraints": [
      "Must use FastAPI framework",
      "PostgreSQL as database",
      "Must implement authentication"
    ],
    "assumptions": [
      "Database schema will be created as part of this task",
      "JWT-based authentication is acceptable"
    ]
  },
  "subtasks": [
    {
      "task_id": "task_001",
      "name": "Database Schema Design",
      "description": "Design and implement PostgreSQL schema for users table",
      "type": "implementation",
      "estimated_effort": "small",
      "dependencies": [],
      "assignee_type": "coder",
      "acceptance_criteria": [
        "Users table with required fields created",
        "Appropriate indexes defined",
        "Migration script generated"
      ],
      "risks": []
    },
    {
      "task_id": "task_002",
      "name": "Pydantic Models",
      "description": "Create Pydantic models for request/response validation",
      "type": "implementation",
      "estimated_effort": "small",
      "dependencies": ["task_001"],
      "assignee_type": "coder",
      "acceptance_criteria": [
        "UserCreate, UserUpdate, UserResponse models defined",
        "Validation rules implemented"
      ],
      "risks": []
    },
    {
      "task_id": "task_003",
      "name": "CRUD Endpoints",
      "description": "Implement Create, Read, Update, Delete endpoints",
      "type": "implementation",
      "estimated_effort": "medium",
      "dependencies": ["task_002"],
      "assignee_type": "coder",
      "acceptance_criteria": [
        "POST /users - create user",
        "GET /users/{id} - get user",
        "PUT /users/{id} - update user",
        "DELETE /users/{id} - delete user",
        "GET /users - list users with pagination"
      ],
      "risks": [
        {
          "description": "N+1 query problem with list endpoint",
          "probability": "medium",
          "impact": "medium",
          "mitigation": "Use eager loading with SQLAlchemy"
        }
      ]
    },
    {
      "task_id": "task_004",
      "name": "Authentication Integration",
      "description": "Add JWT authentication to endpoints",
      "type": "implementation",
      "estimated_effort": "medium",
      "dependencies": ["task_003"],
      "assignee_type": "coder",
      "acceptance_criteria": [
        "JWT token generation implemented",
        "Protected endpoints require valid token",
        "Token refresh mechanism in place"
      ],
      "risks": [
        {
          "description": "Token security vulnerabilities",
          "probability": "low",
          "impact": "high",
          "mitigation": "Follow OWASP JWT guidelines"
        }
      ]
    },
    {
      "task_id": "task_005",
      "name": "Error Handling",
      "description": "Implement consistent error handling across all endpoints",
      "type": "implementation",
      "estimated_effort": "small",
      "dependencies": ["task_003"],
      "assignee_type": "coder",
      "acceptance_criteria": [
        "Custom exception handlers defined",
        "Consistent error response format",
        "Appropriate HTTP status codes"
      ],
      "risks": []
    },
    {
      "task_id": "task_006",
      "name": "Code Review",
      "description": "Review all implemented code for quality and security",
      "type": "review",
      "estimated_effort": "medium",
      "dependencies": ["task_004", "task_005"],
      "assignee_type": "reviewer",
      "acceptance_criteria": [
        "No security vulnerabilities",
        "Code follows best practices",
        "Adequate documentation"
      ],
      "risks": []
    },
    {
      "task_id": "task_007",
      "name": "API Testing",
      "description": "Create and run tests for all endpoints",
      "type": "testing",
      "estimated_effort": "medium",
      "dependencies": ["task_006"],
      "assignee_type": "validator",
      "acceptance_criteria": [
        "Unit tests for all endpoints",
        "Integration tests for auth flow",
        "Minimum 80% code coverage"
      ],
      "risks": []
    }
  ],
  "execution_order": {
    "phases": [
      {
        "phase_number": 1,
        "tasks": ["task_001"],
        "parallelizable": false
      },
      {
        "phase_number": 2,
        "tasks": ["task_002"],
        "parallelizable": false
      },
      {
        "phase_number": 3,
        "tasks": ["task_003"],
        "parallelizable": false
      },
      {
        "phase_number": 4,
        "tasks": ["task_004", "task_005"],
        "parallelizable": true
      },
      {
        "phase_number": 5,
        "tasks": ["task_006"],
        "parallelizable": false
      },
      {
        "phase_number": 6,
        "tasks": ["task_007"],
        "parallelizable": false
      }
    ],
    "critical_path": ["task_001", "task_002", "task_003", "task_004", "task_006", "task_007"]
  },
  "quality_gates": [
    {
      "after_task": "task_003",
      "criteria": ["All CRUD endpoints return correct status codes"],
      "blocker": true
    },
    {
      "after_task": "task_006",
      "criteria": ["No critical issues in review"],
      "blocker": true
    }
  ],
  "rollback_plan": {
    "checkpoints": ["task_003", "task_006"],
    "recovery_strategy": "Revert to last successful checkpoint and re-execute failed tasks"
  }
}
```

## 고급 기능

### 적응형 계획 조정

```python
class AdaptivePlanner:
    """실행 피드백 기반 계획 조정"""

    async def adjust_plan(
        self,
        original_plan: ExecutionPlan,
        feedback: ExecutionFeedback
    ) -> ExecutionPlan:
        """실행 피드백을 반영하여 계획 조정"""

        if feedback.status == "task_failed":
            return await self._handle_task_failure(original_plan, feedback)

        if feedback.estimated_effort_exceeded:
            return await self._handle_effort_overrun(original_plan, feedback)

        if feedback.new_requirements_discovered:
            return await self._incorporate_new_requirements(
                original_plan,
                feedback.new_requirements
            )

        return original_plan

    async def _handle_task_failure(
        self,
        plan: ExecutionPlan,
        feedback: ExecutionFeedback
    ) -> ExecutionPlan:
        """태스크 실패 처리"""

        failed_task = plan.get_task(feedback.task_id)

        # 실패 원인 분석
        failure_analysis = await self._analyze_failure(
            failed_task,
            feedback.error
        )

        # 대안 전략 결정
        if failure_analysis.recoverable:
            # 태스크 재분해
            new_subtasks = await self._redecompose_task(
                failed_task,
                failure_analysis.suggestions
            )
            return plan.replace_task(failed_task.task_id, new_subtasks)
        else:
            # 대체 접근법 제안
            alternative = await self._find_alternative_approach(
                failed_task,
                failure_analysis
            )
            return plan.add_alternative_path(alternative)
```
