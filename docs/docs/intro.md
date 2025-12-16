---
sidebar_position: 1
---

# Multi-Agent Orchestration System

Production-Level Prompt-Centric 멀티 에이전트 시스템 설계 가이드

## 개요

이 문서는 **Orchestrator, Planner, Executor, Coder, Reviewer, Validator** 등 역할 기반 에이전트들로 구성된 프로덕션 레벨 멀티 에이전트 시스템을 **프롬프트 중심**으로 설계하는 방법을 상세히 다룹니다.

## 핵심 철학

### 1. Prompt-Centric Design

```
┌─────────────────────────────────────────────────────────────┐
│                    PROMPT = SPECIFICATION                    │
│                                                             │
│  프롬프트는 단순한 입력이 아닌, 에이전트의 행동을 정의하는    │
│  "실행 가능한 명세서(Executable Specification)"입니다.        │
└─────────────────────────────────────────────────────────────┘
```

프롬프트 중심 설계의 핵심 원칙:

- **Declarative Behavior**: 에이전트가 "무엇을" 해야 하는지 선언적으로 정의
- **Contextual Injection**: 실행 시점에 필요한 컨텍스트를 동적으로 주입
- **Composable Prompts**: 재사용 가능한 프롬프트 블록으로 복잡한 행동 구성

### 2. Role-Based Agent Architecture

```
                    ┌──────────────────┐
                    │   Orchestrator   │
                    │  (Task Router)   │
                    └────────┬─────────┘
                             │
           ┌─────────────────┼─────────────────┐
           │                 │                 │
           ▼                 ▼                 ▼
    ┌──────────┐      ┌──────────┐      ┌──────────┐
    │  Planner │      │ Executor │      │ Reviewer │
    └────┬─────┘      └────┬─────┘      └────┬─────┘
         │                 │                  │
         │           ┌─────┴─────┐           │
         │           │           │           │
         ▼           ▼           ▼           ▼
    ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐
    │ Coder  │  │ Tester │  │Debugger│  │Validator│
    └────────┘  └────────┘  └────────┘  └────────┘
```

### 3. Production-Ready 요구사항

| 요구사항 | 설명 |
|---------|------|
| **Reliability** | 장애 복구, 재시도 로직, 타임아웃 처리 |
| **Observability** | 로깅, 트레이싱, 메트릭 수집 |
| **Scalability** | 수평적 확장, 로드 밸런싱 |
| **Security** | 프롬프트 인젝션 방지, 권한 관리 |
| **Maintainability** | 버전 관리, A/B 테스팅, 롤백 |

## 시스템 구성요소

### Core Agents

1. **[Orchestrator](/docs/agents/orchestrator)** - 전체 워크플로우 조율 및 태스크 라우팅
2. **[Planner](/docs/agents/planner)** - 복잡한 태스크의 분해 및 실행 계획 수립
3. **[Executor](/docs/agents/executor)** - 계획된 태스크의 실제 실행
4. **[Coder](/docs/agents/coder)** - 코드 생성, 수정, 리팩토링
5. **[Reviewer](/docs/agents/reviewer)** - 코드 및 결과물 검토
6. **[Validator](/docs/agents/validator)** - 출력물 검증 및 품질 보증

### Prompt Components

1. **[System Prompts](/docs/prompts/system/base-template)** - 에이전트의 기본 행동 정의
2. **[Task Prompts](/docs/prompts/task/decomposition)** - 태스크별 지시사항
3. **[Templates](/docs/prompts/templates/production-ready)** - 프로덕션 레벨 프롬프트 템플릿

## Quick Start

```python
from multi_agent_system import AgentOrchestrator, AgentConfig

# 에이전트 시스템 초기화
orchestrator = AgentOrchestrator(
    config=AgentConfig(
        model="claude-3-opus",
        max_iterations=10,
        enable_tracing=True
    )
)

# 태스크 실행
result = await orchestrator.execute(
    task="사용자 인증 시스템을 구현해주세요",
    context={
        "codebase": "/path/to/project",
        "language": "python",
        "framework": "fastapi"
    }
)
```

## 다음 단계

1. [Architecture Overview](/docs/architecture/overview)에서 전체 아키텍처 이해하기
2. [Agent Overview](/docs/agents/overview)에서 각 에이전트 역할 파악하기
3. [Prompt Templates](/docs/prompts/templates/production-ready)에서 실제 프롬프트 확인하기
