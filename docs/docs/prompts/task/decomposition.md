---
sidebar_position: 1
---

# Task Decomposition Prompts

## 개요

태스크 분해 프롬프트는 복잡한 태스크를 실행 가능한 서브태스크로 분해하는 방법을 지시합니다.

## 분해 프롬프트 템플릿

```markdown
# Task Decomposition

## Objective
Decompose the following complex task into manageable, executable subtasks.

## Input Task
[task_description]

## Context
- Project: [project_name]
- Technology Stack: [tech_stack]
- Constraints: [constraints]

## Decomposition Guidelines

### Principles
1. **Atomic Tasks**: Each subtask should be independently completable
2. **Clear Boundaries**: Define explicit inputs and outputs for each subtask
3. **Measurable**: Include acceptance criteria for verification
4. **Ordered**: Identify dependencies and optimal execution order

### Decomposition Process

1. **Identify Components**
   - What are the major functional components?
   - What are the technical layers involved?

2. **Map Dependencies**
   - Which subtasks depend on others?
   - Which can be parallelized?

3. **Define Interfaces**
   - What are the inputs/outputs of each subtask?
   - How do subtasks communicate?

4. **Estimate Effort**
   - What is the relative complexity of each subtask?
   - Which subtasks are on the critical path?

## Output Format

```json
{
  "decomposition_id": "string",
  "original_task": "string - original task description",
  "analysis": {
    "complexity": "simple | moderate | complex",
    "estimated_total_effort": "small | medium | large",
    "parallelization_potential": "none | partial | high"
  },
  "subtasks": [
    {
      "id": "string",
      "name": "string",
      "description": "string",
      "type": "research | design | implementation | testing | review",
      "inputs": ["string - required inputs"],
      "outputs": ["string - expected outputs"],
      "dependencies": ["subtask_id"],
      "estimated_effort": "small | medium | large",
      "assignee_type": "planner | coder | reviewer | validator",
      "acceptance_criteria": ["criterion 1", "criterion 2"]
    }
  ],
  "execution_graph": {
    "phases": [
      {
        "phase": 1,
        "parallel_tasks": ["subtask_id_1", "subtask_id_2"]
      }
    ],
    "critical_path": ["subtask_id_1", "subtask_id_3"]
  }
}
```

## Example

### Input
"Build a REST API for user authentication with login, registration, and password reset"

### Output
```json
{
  "decomposition_id": "decomp_001",
  "original_task": "Build a REST API for user authentication with login, registration, and password reset",
  "analysis": {
    "complexity": "moderate",
    "estimated_total_effort": "medium",
    "parallelization_potential": "partial"
  },
  "subtasks": [
    {
      "id": "ST001",
      "name": "Database Schema Design",
      "description": "Design user table with necessary fields for authentication",
      "type": "design",
      "inputs": ["requirements"],
      "outputs": ["schema definition", "migration script"],
      "dependencies": [],
      "estimated_effort": "small",
      "assignee_type": "coder",
      "acceptance_criteria": [
        "User table has id, email, password_hash, created_at",
        "Appropriate indexes defined"
      ]
    },
    {
      "id": "ST002",
      "name": "Implement Registration",
      "description": "Create POST /register endpoint",
      "type": "implementation",
      "inputs": ["schema definition"],
      "outputs": ["registration endpoint"],
      "dependencies": ["ST001"],
      "estimated_effort": "medium",
      "assignee_type": "coder",
      "acceptance_criteria": [
        "Validates email format",
        "Hashes password securely",
        "Returns 201 on success",
        "Returns 409 on duplicate email"
      ]
    },
    {
      "id": "ST003",
      "name": "Implement Login",
      "description": "Create POST /login endpoint with JWT generation",
      "type": "implementation",
      "inputs": ["schema definition"],
      "outputs": ["login endpoint", "JWT utilities"],
      "dependencies": ["ST001"],
      "estimated_effort": "medium",
      "assignee_type": "coder",
      "acceptance_criteria": [
        "Verifies credentials correctly",
        "Returns JWT on success",
        "Returns 401 on failure"
      ]
    },
    {
      "id": "ST004",
      "name": "Implement Password Reset",
      "description": "Create password reset flow with token",
      "type": "implementation",
      "inputs": ["schema definition", "email service"],
      "outputs": ["password reset endpoints"],
      "dependencies": ["ST001"],
      "estimated_effort": "medium",
      "assignee_type": "coder",
      "acceptance_criteria": [
        "Generates secure reset token",
        "Sends reset email",
        "Token expires after 1 hour",
        "Validates token on reset"
      ]
    },
    {
      "id": "ST005",
      "name": "Security Review",
      "description": "Review all endpoints for security vulnerabilities",
      "type": "review",
      "inputs": ["all endpoints"],
      "outputs": ["security report"],
      "dependencies": ["ST002", "ST003", "ST004"],
      "estimated_effort": "small",
      "assignee_type": "reviewer",
      "acceptance_criteria": [
        "No SQL injection vulnerabilities",
        "Passwords properly hashed",
        "No sensitive data in logs"
      ]
    },
    {
      "id": "ST006",
      "name": "Write Tests",
      "description": "Create unit and integration tests",
      "type": "testing",
      "inputs": ["all endpoints"],
      "outputs": ["test suite"],
      "dependencies": ["ST002", "ST003", "ST004"],
      "estimated_effort": "medium",
      "assignee_type": "validator",
      "acceptance_criteria": [
        "Coverage > 80%",
        "All endpoints tested",
        "Edge cases covered"
      ]
    }
  ],
  "execution_graph": {
    "phases": [
      {"phase": 1, "parallel_tasks": ["ST001"]},
      {"phase": 2, "parallel_tasks": ["ST002", "ST003", "ST004"]},
      {"phase": 3, "parallel_tasks": ["ST005", "ST006"]}
    ],
    "critical_path": ["ST001", "ST002", "ST005"]
  }
}
```
```

## 분해 전략

### 1. 기능적 분해 (Functional)

```markdown
태스크를 기능 단위로 분해합니다.

Example: E-commerce Checkout
├── Cart Management
│   ├── Add to cart
│   ├── Update quantity
│   └── Remove item
├── Payment Processing
│   ├── Payment method selection
│   ├── Payment validation
│   └── Transaction processing
└── Order Completion
    ├── Order creation
    ├── Inventory update
    └── Confirmation email
```

### 2. 계층적 분해 (Layered)

```markdown
기술 계층별로 분해합니다.

Example: API Feature
├── Presentation Layer
│   ├── Route definition
│   └── Request validation
├── Business Layer
│   ├── Business logic
│   └── Validation rules
├── Data Layer
│   ├── Database queries
│   └── Data transformation
└── Infrastructure
    ├── Logging
    └── Error handling
```

### 3. 파이프라인 분해 (Pipeline)

```markdown
데이터 처리 흐름으로 분해합니다.

Example: Data Processing
Input → Parse → Validate → Transform → Enrich → Store → Output
```
