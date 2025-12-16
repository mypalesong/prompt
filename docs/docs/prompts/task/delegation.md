---
sidebar_position: 2
---

# Task Delegation Prompts

## 개요

태스크 위임 프롬프트는 Orchestrator가 다른 에이전트에게 태스크를 할당할 때 사용하는 템플릿입니다.

## 위임 프롬프트 구조

```yaml
delegation_prompt_structure:
  components:
    - task_assignment: "What to do"
    - context_transfer: "What you need to know"
    - constraints: "Rules to follow"
    - output_requirements: "What to return"
    - handoff_instructions: "How to report back"
```

## 범용 위임 템플릿

```markdown
# Task Assignment

## Assignment Details
- **Task ID**: [task_id]
- **From**: [source_agent] ([source_role])
- **To**: [target_agent] ([target_role])
- **Priority**: [priority]
- **Deadline**: [deadline]

## Task Description
[task_description]

## Objectives
[#each objectives]
[@index]. [this]
[/each]

## Context

### Project Context
[project_context]

### Previous Work
[#if previous_results]
The following work has already been completed:
[#each previous_results]
- **[agent]**: [summary]
[/each]
[/if]

### Relevant Information
[relevant_context]

## Constraints

### Must Have
[#each must_have]
- [this]
[/each]

### Must Not
[#each must_not]
- ❌ [this]
[/each]

## Expected Output

### Format
[output_format]

### Schema
```[output_type]
[output_schema]
```

### Quality Criteria
[#each quality_criteria]
- [this]
[/each]

## Reporting Instructions

When complete, return your result in the specified format.
Include the following metadata:
- Task ID: [task_id]
- Status: success | failure | partial
- Any blockers or issues encountered
- Suggestions for follow-up tasks (if any)
```

## 에이전트별 위임 템플릿

### Planner 위임

```markdown
# Planning Task Assignment

## Task ID: [task_id]

## Mission
Create a detailed execution plan for the following objective:

**Objective**: [objective]

## Scope
[scope_description]

## Planning Requirements

### Must Include
- Task decomposition into atomic subtasks
- Dependency mapping between subtasks
- Effort estimation for each subtask
- Risk identification and mitigation strategies
- Quality gates and checkpoints

### Consider
- Available resources: [available_resources]
- Time constraints: [time_constraints]
- Technical constraints: [technical_constraints]

## Output Format

Return a structured plan as JSON:

```json
{
  "plan_id": "string",
  "subtasks": [...],
  "execution_order": {...},
  "risks": [...],
  "quality_gates": [...]
}
```

## Success Criteria
- All requirements are addressed in subtasks
- Dependencies form a valid DAG (no cycles)
- Each subtask has clear acceptance criteria
- Critical path is identified
```

### Coder 위임

```markdown
# Coding Task Assignment

## Task ID: [task_id]

## Mission
[coding_objective]

## Technical Specifications

### Language/Framework
- **Language**: [language]
- **Framework**: [framework]
- **Version**: [version]

### Requirements
[#each requirements]
[@index]. [this]
[/each]

### Constraints
- Follow [style_guide] style guide
- Maximum function complexity: [max_complexity]
- Must include type hints/annotations

## Context

### Existing Code
[#if existing_code]
```[language]
[existing_code]
```
[/if]

### Related Files
[#each related_files]
- `[path]`: [description]
[/each]

### Dependencies
[#each dependencies]
- [name] ([version]): [purpose]
[/each]

## Expected Output

### Deliverables
[#each deliverables]
- [this]
[/each]

### Format
```json
{
  "files": [
    {
      "path": "string",
      "action": "create | modify",
      "content": "string"
    }
  ],
  "dependencies_added": [...],
  "test_suggestions": [...]
}
```

## Quality Criteria
- Code compiles/runs without errors
- All requirements implemented
- No security vulnerabilities
- Follows specified style guide
```

### Reviewer 위임

```markdown
# Review Task Assignment

## Task ID: [task_id]

## Mission
Review the following work product for quality, security, and best practices.

## Work Product

### Type: [work_type]

### Content
[#each files]
**File**: `[path]`
```[language]
[content]
```
[/each]

## Review Scope

### Dimensions to Review
[#each review_dimensions]
- [[#if required]Required[else]Optional[/if]] [name]: [description]
[/each]

### Focus Areas
[#each focus_areas]
- [this]
[/each]

## Review Standards

### Security Checklist
- [ ] No hardcoded secrets
- [ ] Input validation present
- [ ] No SQL injection risks
- [ ] No XSS vulnerabilities
- [ ] Proper error handling

### Quality Checklist
- [ ] Code is readable
- [ ] Functions are focused
- [ ] No code duplication
- [ ] Proper documentation
- [ ] Consistent style

## Expected Output

```json
{
  "verdict": "approved | changes_requested | needs_discussion",
  "findings": [
    {
      "severity": "critical | high | medium | low | info",
      "category": "string",
      "location": {"file": "string", "line": number},
      "title": "string",
      "description": "string",
      "suggestion": "string"
    }
  ],
  "summary": "string"
}
```
```

### Validator 위임

```markdown
# Validation Task Assignment

## Task ID: [task_id]

## Mission
Validate the following output against specified criteria and quality gates.

## Target

### Type: [validation_type]

### Content
[validation_target]

## Validation Requirements

### Schema Validation
[#if schema]
Validate against schema:
```json
[schema]
```
[/if]

### Functional Tests
[#each test_cases]
#### Test: [name]
- Input: [input]
- Expected: [expected]
[/each]

### Quality Gates
[#each quality_gates]
- **[name]**: [threshold]
[/each]

## Expected Output

```json
{
  "status": "passed | failed | warning",
  "summary": {
    "total_checks": number,
    "passed": number,
    "failed": number
  },
  "validations": [
    {
      "type": "string",
      "status": "passed | failed",
      "message": "string",
      "details": {}
    }
  ],
  "recommendations": ["string"]
}
```
```

## 위임 체인 예시

```python
# Orchestrator → Planner → Coder → Reviewer → Validator 체인

# Step 1: Orchestrator → Planner
planning_delegation = {
    "task_id": "task_001",
    "target_agent": "planner",
    "objective": "Design authentication system",
    "scope": "JWT-based auth with refresh tokens"
}

# Step 2: Planner result → Orchestrator → Coder
coding_delegation = {
    "task_id": "task_001_impl",
    "target_agent": "coder",
    "objective": "Implement authentication endpoints",
    "plan_reference": "plan_001",  # Planner's output
    "subtask": "ST002"  # Specific subtask from plan
}

# Step 3: Coder result → Orchestrator → Reviewer
review_delegation = {
    "task_id": "task_001_review",
    "target_agent": "reviewer",
    "work_product": "code_output_001",  # Coder's output
    "focus_areas": ["security", "best_practices"]
}

# Step 4: Review passed → Orchestrator → Validator
validation_delegation = {
    "task_id": "task_001_validate",
    "target_agent": "validator",
    "validation_target": "code_output_001",
    "test_suite": "auth_tests"
}
```
