---
sidebar_position: 1
---

# Prompts Overview

## 프롬프트 아키텍처

멀티 에이전트 시스템에서 프롬프트는 에이전트의 행동을 정의하는 핵심 요소입니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        PROMPT ARCHITECTURE                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                     SYSTEM PROMPTS                               │   │
│   │  ┌───────────┐   ┌───────────┐   ┌───────────┐                  │   │
│   │  │   Base    │   │   Role    │   │Capability │                  │   │
│   │  │ Template  │ + │Definition │ + │ Injection │ = System Prompt  │   │
│   │  └───────────┘   └───────────┘   └───────────┘                  │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│                              ▼                                          │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                      TASK PROMPTS                                │   │
│   │  ┌───────────┐   ┌───────────┐   ┌───────────┐                  │   │
│   │  │Decomposition│   │Delegation │   │Aggregation│                  │   │
│   │  └───────────┘   └───────────┘   └───────────┘                  │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                              │                                          │
│                              ▼                                          │
│   ┌─────────────────────────────────────────────────────────────────┐   │
│   │                   CONTEXT INJECTION                              │   │
│   │  ┌───────────┐   ┌───────────┐   ┌───────────┐                  │   │
│   │  │ Project   │   │Conversation│   │ Runtime   │                  │   │
│   │  │ Context   │ + │  History  │ + │  State    │ = Final Prompt   │   │
│   │  └───────────┘   └───────────┘   └───────────┘                  │   │
│   └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 프롬프트 구성 요소

### 1. System Prompts (정적)

에이전트의 기본 정체성과 행동 규칙을 정의합니다.

| 구성요소 | 목적 | 변경 빈도 |
|---------|------|----------|
| Base Template | 공통 행동 규칙 | 드물게 |
| Role Definition | 에이전트 역할 정의 | 드물게 |
| Capability Injection | 사용 가능한 기능 | 설정 시 |

### 2. Task Prompts (동적)

실행할 태스크의 구체적인 지시사항을 포함합니다.

| 구성요소 | 목적 | 변경 빈도 |
|---------|------|----------|
| Decomposition | 태스크 분해 지시 | 매 태스크 |
| Delegation | 위임 지시 | 매 위임 |
| Aggregation | 결과 통합 지시 | 매 통합 |

### 3. Context Injection (실시간)

실행 시점의 컨텍스트를 주입합니다.

| 구성요소 | 목적 | 변경 빈도 |
|---------|------|----------|
| Project Context | 프로젝트 정보 | 세션당 |
| Conversation History | 대화 이력 | 매 턴 |
| Runtime State | 실행 상태 | 실시간 |

## 프롬프트 조합 흐름

```python
class PromptBuilder:
    """프롬프트 조합 빌더"""

    def build_final_prompt(
        self,
        agent_type: AgentType,
        task: Task,
        context: ExecutionContext
    ) -> str:
        """최종 프롬프트 구성"""

        # 1. System Prompt 로드
        system_prompt = self._load_system_prompt(agent_type)

        # 2. Task Prompt 구성
        task_prompt = self._build_task_prompt(task)

        # 3. Context 주입
        context_section = self._inject_context(context)

        # 4. 조합
        final_prompt = f"""
{system_prompt}

---

# Current Context
{context_section}

---

# Task
{task_prompt}
"""
        return final_prompt
```

## 프롬프트 설계 원칙

### 1. 명확성 (Clarity)

```markdown
❌ BAD: "코드를 잘 작성하세요"
✅ GOOD: "다음 요구사항을 충족하는 Python 함수를 작성하세요:
         - 입력: 정수 리스트
         - 출력: 정렬된 리스트
         - 시간복잡도: O(n log n) 이하"
```

### 2. 구조화 (Structure)

```markdown
❌ BAD: 긴 단락의 지시사항

✅ GOOD:
## Task
[태스크 설명]

## Requirements
- 요구사항 1
- 요구사항 2

## Constraints
- 제약조건 1
- 제약조건 2

## Output Format
[출력 형식 명세]
```

### 3. 예시 포함 (Examples)

```markdown
## Examples

### Example 1: Simple case
Input: [3, 1, 2]
Output: [1, 2, 3]

### Example 2: Edge case
Input: []
Output: []
```

### 4. 출력 형식 명시 (Output Format)

```markdown
## Output Format
Respond with valid JSON matching this schema:
```json
{
  "result": "string",
  "confidence": 0.0-1.0,
  "reasoning": "string"
}
```
```

## 프롬프트 카탈로그

| 카테고리 | 프롬프트 | 용도 |
|---------|---------|------|
| **System** | [Base Template](/docs/prompts/system/base-template) | 공통 기반 |
| **System** | [Role Definition](/docs/prompts/system/role-definition) | 역할 정의 |
| **System** | [Capability Injection](/docs/prompts/system/capability-injection) | 기능 주입 |
| **Task** | [Decomposition](/docs/prompts/task/decomposition) | 태스크 분해 |
| **Task** | [Delegation](/docs/prompts/task/delegation) | 태스크 위임 |
| **Task** | [Aggregation](/docs/prompts/task/aggregation) | 결과 통합 |
| **Templates** | [Production Ready](/docs/prompts/templates/production-ready) | 실전 템플릿 |
| **Templates** | [Examples](/docs/prompts/templates/examples) | 예시 모음 |
