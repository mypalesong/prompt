---
sidebar_position: 2
---

# Prompt-Centric Design

## 프롬프트 중심 설계 철학

### 전통적 접근 vs 프롬프트 중심 접근

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        TRADITIONAL APPROACH                              │
│                                                                         │
│    Code Logic ──▶ Hardcoded Behavior ──▶ Fixed Output                   │
│                                                                         │
│    - 행동 변경시 코드 수정 필요                                           │
│    - 배포 사이클 필요                                                     │
│    - 테스트 재실행 필요                                                   │
└─────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                       PROMPT-CENTRIC APPROACH                            │
│                                                                         │
│    Prompt Template ──▶ Dynamic Injection ──▶ Adaptive Output            │
│                                                                         │
│    - 행동 변경시 프롬프트만 수정                                          │
│    - 즉시 반영 가능                                                       │
│    - A/B 테스팅 용이                                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

## 프롬프트 계층 구조

### Layered Prompt Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     SYSTEM LAYER (L0)                           │
│                                                                 │
│  "당신은 {role}입니다. 당신의 핵심 책임은 {responsibilities}    │
│   입니다."                                                       │
│                                                                 │
│  - 에이전트의 정체성 정의                                         │
│  - 불변하는 기본 행동 규칙                                        │
│  - 안전 가드레일                                                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CAPABILITY LAYER (L1)                        │
│                                                                 │
│  "당신은 다음 도구들을 사용할 수 있습니다: {tools}               │
│   다음 형식으로 응답해야 합니다: {output_format}"                │
│                                                                 │
│  - 사용 가능한 도구/기능 정의                                     │
│  - 출력 형식 명세                                                 │
│  - 제약 조건                                                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     CONTEXT LAYER (L2)                          │
│                                                                 │
│  "현재 프로젝트: {project_context}                               │
│   관련 코드: {relevant_code}                                     │
│   이전 대화: {conversation_history}"                             │
│                                                                 │
│  - 실행 컨텍스트 주입                                             │
│  - 관련 정보 제공                                                 │
│  - 히스토리/상태 정보                                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      TASK LAYER (L3)                            │
│                                                                 │
│  "다음 태스크를 수행하세요: {task_description}                   │
│   입력: {input}                                                  │
│   기대 출력: {expected_output}"                                  │
│                                                                 │
│  - 구체적인 태스크 지시                                           │
│  - 입력 데이터                                                    │
│  - 기대 결과 명세                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 프롬프트 구성 요소

### 1. Identity Block

```yaml
identity_block:
  template: |
    # Identity
    You are {agent_name}, a specialized AI agent in a multi-agent system.

    ## Core Identity
    - Role: {role}
    - Domain: {domain}
    - Expertise Level: {expertise_level}

    ## Personality Traits
    - Communication Style: {communication_style}
    - Decision Making: {decision_approach}
    - Risk Tolerance: {risk_level}

  variables:
    agent_name: string
    role: enum[orchestrator, planner, executor, coder, reviewer, validator]
    domain: string
    expertise_level: enum[junior, mid, senior, expert]
    communication_style: enum[concise, detailed, technical, friendly]
    decision_approach: enum[conservative, balanced, aggressive]
    risk_level: enum[low, medium, high]
```

### 2. Capability Block

```yaml
capability_block:
  template: |
    # Capabilities

    ## Available Tools
    You have access to the following tools:

    [#each tools]
    ### [name]
    - Description: [description]
    - Parameters: [parameters]
    - Returns: [returns]
    - Example: [example]
    [/each]

    ## Output Formats
    You must respond in the following format:

    ```[output_format]
    [output_schema]
    ```

    ## Constraints
    [#each constraints]
    - [this]
    [/each]

  variables:
    tools: Tool[]
    output_format: enum[json, yaml, markdown, code]
    output_schema: string
    constraints: string[]
```

### 3. Context Block

```yaml
context_block:
  template: |
    # Context

    ## Project Context
    [project_context]

    ## Current State
    - Session ID: [session_id]
    - Previous Steps: [previous_steps]
    - Current Phase: [current_phase]

    ## Relevant Information
    [#if code_context]
    ### Code Context
    ```[language]
    [code_context]
    ```
    [/if]

    [#if documentation]
    ### Documentation
    [documentation]
    [/if]

    [#if conversation_history]
    ### Conversation History
    [conversation_history]
    [/if]

  variables:
    project_context: string
    session_id: string
    previous_steps: Step[]
    current_phase: string
    code_context: string?
    language: string?
    documentation: string?
    conversation_history: Message[]?
```

### 4. Task Block

```yaml
task_block:
  template: |
    # Task

    ## Objective
    [task_objective]

    ## Input
    [task_input]

    ## Requirements
    [#each requirements]
    - [this]
    [/each]

    ## Expected Output
    [expected_output_description]

    ## Quality Criteria
    [#each quality_criteria]
    - [criterion]: [description]
    [/each]

    ## Examples
    [#each examples]
    ### Example [@index]
    Input: [input]
    Output: [output]
    [/each]

  variables:
    task_objective: string
    task_input: any
    requirements: string[]
    expected_output_description: string
    quality_criteria: QualityCriterion[]
    examples: Example[]
```

## 프롬프트 조합 패턴

### 1. Template Composition

```python
class PromptComposer:
    def __init__(self):
        self.template_engine = TemplateEngine()

    def compose(
        self,
        identity: IdentityBlock,
        capability: CapabilityBlock,
        context: ContextBlock,
        task: TaskBlock
    ) -> str:
        """프롬프트 블록들을 조합하여 최종 프롬프트 생성"""

        sections = [
            self._render_section("SYSTEM", identity),
            self._render_section("CAPABILITIES", capability),
            self._render_section("CONTEXT", context),
            self._render_section("TASK", task)
        ]

        return "\n\n---\n\n".join(sections)

    def _render_section(self, name: str, block: PromptBlock) -> str:
        template = block.get_template()
        variables = block.get_variables()
        return self.template_engine.render(template, variables)
```

### 2. Dynamic Injection

```python
class DynamicInjector:
    def __init__(self):
        self.context_provider = ContextProvider()
        self.tool_registry = ToolRegistry()

    async def inject(
        self,
        base_prompt: str,
        runtime_context: RuntimeContext
    ) -> str:
        """런타임에 동적으로 컨텍스트 주입"""

        # 관련 코드 검색 및 주입
        relevant_code = await self.context_provider.get_relevant_code(
            runtime_context.query,
            runtime_context.codebase
        )

        # 사용 가능한 도구 목록 주입
        available_tools = self.tool_registry.get_tools_for_agent(
            runtime_context.agent_type
        )

        # 이전 실행 결과 주입
        previous_results = runtime_context.execution_history.get_recent(5)

        injected_prompt = base_prompt.format(
            relevant_code=relevant_code,
            available_tools=available_tools,
            previous_results=previous_results,
            **runtime_context.additional_vars
        )

        return injected_prompt
```

### 3. Conditional Prompting

```python
class ConditionalPromptBuilder:
    def build(self, conditions: Dict[str, bool], blocks: Dict[str, str]) -> str:
        """조건에 따라 프롬프트 블록 포함/제외"""

        prompt_parts = []

        for condition_name, is_active in conditions.items():
            if is_active and condition_name in blocks:
                prompt_parts.append(blocks[condition_name])

        return "\n\n".join(prompt_parts)

# 사용 예시
builder = ConditionalPromptBuilder()
prompt = builder.build(
    conditions={
        "include_examples": task.complexity > 7,
        "include_safety_rules": task.involves_external_api,
        "include_performance_hints": task.is_performance_critical
    },
    blocks={
        "include_examples": EXAMPLES_BLOCK,
        "include_safety_rules": SAFETY_BLOCK,
        "include_performance_hints": PERFORMANCE_BLOCK
    }
)
```

## 프롬프트 버전 관리

### Version Control Strategy

```yaml
prompt_versioning:
  schema_version: "1.0"

  version_format: "{major}.{minor}.{patch}"

  version_rules:
    major:
      - "Breaking changes to output format"
      - "Removal of capabilities"
      - "Fundamental behavior changes"
    minor:
      - "New capabilities added"
      - "Non-breaking improvements"
      - "New optional parameters"
    patch:
      - "Bug fixes"
      - "Wording improvements"
      - "Typo corrections"

  deployment_strategy:
    canary:
      percentage: 10
      duration: "24h"
      rollback_threshold:
        error_rate: 0.05
        latency_p99: 10000
    gradual:
      stages: [10, 25, 50, 75, 100]
      stage_duration: "12h"
```

### A/B Testing Framework

```python
class PromptABTester:
    def __init__(self):
        self.metrics_collector = MetricsCollector()

    async def run_test(
        self,
        variant_a: PromptVersion,
        variant_b: PromptVersion,
        test_config: ABTestConfig
    ) -> ABTestResult:
        """두 프롬프트 버전의 A/B 테스트 실행"""

        results = {"A": [], "B": []}

        for _ in range(test_config.sample_size):
            # 50/50 트래픽 분배
            variant = random.choice(["A", "B"])
            prompt = variant_a if variant == "A" else variant_b

            # 실행 및 메트릭 수집
            result = await self._execute_with_metrics(prompt)
            results[variant].append(result)

        # 통계적 분석
        analysis = self._analyze_results(results, test_config.metrics)

        return ABTestResult(
            winner=analysis.winner,
            confidence=analysis.confidence,
            metrics_comparison=analysis.metrics,
            recommendation=analysis.recommendation
        )
```

## Best Practices

### 1. 프롬프트 설계 원칙

```markdown
## DO ✅
- 명확하고 구체적인 지시사항 제공
- 예시를 통한 기대 출력 형식 명시
- 단계별로 구조화된 태스크 분해
- 적절한 제약 조건 설정

## DON'T ❌
- 모호하거나 해석의 여지가 있는 표현
- 너무 긴 단일 프롬프트 (토큰 낭비)
- 상충되는 지시사항
- 불필요한 반복
```

### 2. 프롬프트 최적화

```python
class PromptOptimizer:
    def optimize(self, prompt: str) -> str:
        """프롬프트 최적화"""

        # 1. 중복 제거
        prompt = self._remove_redundancy(prompt)

        # 2. 토큰 효율화
        prompt = self._optimize_tokens(prompt)

        # 3. 구조 개선
        prompt = self._improve_structure(prompt)

        return prompt

    def _optimize_tokens(self, prompt: str) -> str:
        """토큰 사용 최적화"""
        optimizations = [
            (r'\n{3,}', '\n\n'),           # 과도한 줄바꿈 제거
            (r' {2,}', ' '),                # 과도한 공백 제거
            (r'please |kindly ', ''),       # 불필요한 공손 표현 제거
        ]

        for pattern, replacement in optimizations:
            prompt = re.sub(pattern, replacement, prompt)

        return prompt
```

### 3. 에러 방지

```yaml
error_prevention:
  injection_protection:
    - "사용자 입력을 직접 프롬프트에 삽입하지 않음"
    - "입력 검증 및 이스케이프 처리"
    - "허용된 문자셋 제한"

  hallucination_mitigation:
    - "명확한 출처 요청"
    - "불확실성 표현 요구"
    - "팩트 체크 단계 포함"

  output_validation:
    - "JSON 스키마 검증"
    - "필수 필드 확인"
    - "타입 검증"
```
