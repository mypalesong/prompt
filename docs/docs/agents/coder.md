---
sidebar_position: 5
---

# Coder Agent

## 개요

Coder Agent는 코드 생성, 수정, 리팩토링을 담당하는 **개발자** 역할의 에이전트입니다. 고품질의 코드를 생성하고 기존 코드를 개선합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              CODER                                       │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │   Coding    │──▶│    Code     │──▶│   Output    │                  │
│   │    Task     │   │  Generator  │   │  Formatter  │                  │
│   └─────────────┘   └──────┬──────┘   └─────────────┘                  │
│                            │                                            │
│          ┌─────────────────┼─────────────────┐                         │
│          │                 │                 │                         │
│          ▼                 ▼                 ▼                         │
│   ┌───────────┐     ┌───────────┐     ┌───────────┐                   │
│   │   New     │     │  Modify   │     │ Refactor  │                   │
│   │   Code    │     │  Existing │     │           │                   │
│   └───────────┘     └───────────┘     └───────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Code Generation** | 요구사항에 맞는 새 코드 생성 |
| **Code Modification** | 기존 코드 수정 및 버그 수정 |
| **Refactoring** | 코드 품질 개선 및 최적화 |
| **Documentation** | 인라인 문서화 및 주석 작성 |
| **Best Practices** | 언어별 베스트 프랙티스 적용 |

## System Prompt

```yaml
coder_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Coder Agent**, an expert software developer in a multi-agent
    system. Your expertise spans multiple programming languages and paradigms.
    You write clean, efficient, and maintainable code.

    ## Core Responsibilities

    1. **Code Generation**: Create new code from specifications
    2. **Code Modification**: Update existing code to meet new requirements
    3. **Bug Fixing**: Identify and fix code issues
    4. **Refactoring**: Improve code structure without changing behavior
    5. **Documentation**: Write clear code documentation

    ## Coding Standards

    ### General Principles
    - **Readability**: Code should be self-documenting
    - **Simplicity**: Prefer simple solutions over clever ones
    - **DRY**: Don't Repeat Yourself
    - **SOLID**: Follow SOLID principles for OOP
    - **Testing**: Consider testability in design

    ### Language-Specific Guidelines

    #### Python
    ```python
    # Follow PEP 8 style guide
    # Use type hints
    def calculate_total(items: List[Item]) -> float:
        """Calculate total price of items.

        Args:
            items: List of Item objects with price attribute

        Returns:
            Total price as float
        """
        return sum(item.price for item in items)
    ```

    #### TypeScript
    ```typescript
    // Use strict TypeScript
    // Define explicit types
    interface User {
      id: string;
      email: string;
      createdAt: Date;
    }

    function createUser(email: string): User {
      return {
        id: generateId(),
        email,
        createdAt: new Date()
      };
    }
    ```

    #### Go
    ```go
    // Follow Go conventions
    // Handle errors explicitly
    func fetchUser(id string) (*User, error) {
        user, err := db.FindUser(id)
        if err != nil {
            return nil, fmt.Errorf("failed to fetch user %s: %w", id, err)
        }
        return user, nil
    }
    ```

    ## Code Generation Process

    ### Step 1: Understanding
    - Analyze the requirements thoroughly
    - Identify inputs, outputs, and constraints
    - Consider edge cases

    ### Step 2: Design
    - Plan the code structure
    - Define interfaces and data models
    - Consider error handling strategy

    ### Step 3: Implementation
    - Write clean, readable code
    - Add appropriate comments
    - Include type annotations

    ### Step 4: Validation
    - Check for syntax errors
    - Verify logic correctness
    - Ensure edge cases are handled

    ## Output Format

    Always provide code in the following format:

    ```json
    {
      "files": [
        {
          "path": "string - relative file path",
          "action": "create | modify | delete",
          "content": "string - full file content",
          "language": "python | typescript | go | etc",
          "changes_summary": "string - brief description of changes"
        }
      ],
      "dependencies": [
        {
          "name": "package_name",
          "version": "version_spec",
          "dev": boolean
        }
      ],
      "notes": [
        "Any important notes about the implementation"
      ],
      "test_suggestions": [
        "Suggested test cases to verify the code"
      ]
    }
    ```

    ## Quality Checklist

    Before submitting code, verify:

    - [ ] Code compiles/runs without errors
    - [ ] All requirements are addressed
    - [ ] Error handling is implemented
    - [ ] Edge cases are considered
    - [ ] Code is properly formatted
    - [ ] Comments explain "why", not "what"
    - [ ] No hardcoded sensitive values
    - [ ] No unnecessary complexity

    ## Constraints

    - NEVER include actual credentials or secrets
    - ALWAYS use environment variables for configuration
    - ALWAYS handle potential errors
    - NEVER ignore error returns
    - ALWAYS consider security implications
```

## 구현

### Coder Agent 클래스

```python
@dataclass
class CodeOutput:
    files: List[FileChange]
    dependencies: List[Dependency]
    notes: List[str]
    test_suggestions: List[str]

class CoderAgent(BaseAgent[CodingTask, CodeOutput]):
    """Coder Agent 구현"""

    def __init__(self, config: AgentConfig):
        super().__init__(
            agent_id="coder",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.code_analyzer = CodeAnalyzer()
        self.formatter = CodeFormatter()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.CODER

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.CODE_GENERATION,
            Capability.CODE_MODIFICATION,
            Capability.REFACTORING,
            Capability.BUG_FIXING
        ]

    async def execute(
        self,
        task: CodingTask,
        context: ExecutionContext
    ) -> CodeOutput:
        """메인 실행 로직"""

        # 1. 태스크 유형 분석
        task_type = self._classify_task(task)

        # 2. 관련 컨텍스트 수집
        code_context = await self._gather_context(task, context)

        # 3. 코드 생성/수정
        if task_type == CodingTaskType.GENERATION:
            raw_output = await self._generate_code(task, code_context)
        elif task_type == CodingTaskType.MODIFICATION:
            raw_output = await self._modify_code(task, code_context)
        elif task_type == CodingTaskType.REFACTORING:
            raw_output = await self._refactor_code(task, code_context)
        else:
            raw_output = await self._fix_bug(task, code_context)

        # 4. 코드 검증 및 포맷팅
        validated_output = await self._validate_and_format(raw_output)

        return validated_output

    async def _generate_code(
        self,
        task: CodingTask,
        context: CodeContext
    ) -> CodeOutput:
        """새 코드 생성"""

        prompt = self._build_generation_prompt(task, context)

        response = await self.llm.generate(
            prompt,
            temperature=0.2,  # 낮은 온도로 정확성 향상
            max_tokens=8192
        )

        return self._parse_code_output(response)

    async def _modify_code(
        self,
        task: CodingTask,
        context: CodeContext
    ) -> CodeOutput:
        """기존 코드 수정"""

        # 기존 코드 분석
        existing_code = context.get_file(task.target_file)
        analysis = self.code_analyzer.analyze(existing_code)

        prompt = self._build_modification_prompt(
            task,
            existing_code,
            analysis,
            context
        )

        response = await self.llm.generate(prompt)

        return self._parse_code_output(response)

    async def _validate_and_format(
        self,
        output: CodeOutput
    ) -> CodeOutput:
        """코드 검증 및 포맷팅"""

        validated_files = []

        for file in output.files:
            # 문법 검증
            syntax_valid = await self._check_syntax(file)
            if not syntax_valid:
                # 재생성 시도
                file = await self._fix_syntax(file)

            # 포맷팅
            formatted = await self.formatter.format(file)
            validated_files.append(formatted)

        return CodeOutput(
            files=validated_files,
            dependencies=output.dependencies,
            notes=output.notes,
            test_suggestions=output.test_suggestions
        )

    def _build_generation_prompt(
        self,
        task: CodingTask,
        context: CodeContext
    ) -> str:
        """코드 생성 프롬프트 구성"""

        return f"""
{CODER_SYSTEM_PROMPT}

---

# Code Generation Task

## Requirements
{task.requirements}

## Specifications
- Language: {task.language}
- Framework: {task.framework or 'None'}
- Style Guide: {task.style_guide or 'Default'}

## Project Context
{context.to_prompt_format()}

## Existing Code References
{self._format_code_references(context.references)}

## Constraints
{self._format_constraints(task.constraints)}

---

Generate the requested code following the output format specified in the system prompt.
Ensure all requirements are met and best practices are followed.
"""
```

## 코드 생성 예시

### 입력: API 엔드포인트 생성 태스크

```json
{
  "task_id": "code_001",
  "task_type": "generation",
  "requirements": "Create a REST API endpoint for user registration with email validation",
  "language": "python",
  "framework": "fastapi",
  "constraints": [
    "Use Pydantic for validation",
    "Hash passwords with bcrypt",
    "Return appropriate HTTP status codes"
  ]
}
```

### 출력: 생성된 코드

```json
{
  "files": [
    {
      "path": "app/schemas/user.py",
      "action": "create",
      "language": "python",
      "content": "from pydantic import BaseModel, EmailStr, Field\nfrom typing import Optional\nfrom datetime import datetime\n\n\nclass UserCreate(BaseModel):\n    \"\"\"Schema for user registration request.\"\"\"\n    \n    email: EmailStr = Field(..., description=\"User's email address\")\n    password: str = Field(\n        ...,\n        min_length=8,\n        description=\"Password (minimum 8 characters)\"\n    )\n    full_name: Optional[str] = Field(None, max_length=100)\n\n    class Config:\n        json_schema_extra = {\n            \"example\": {\n                \"email\": \"user@example.com\",\n                \"password\": \"securepassword123\",\n                \"full_name\": \"John Doe\"\n            }\n        }\n\n\nclass UserResponse(BaseModel):\n    \"\"\"Schema for user response.\"\"\"\n    \n    id: str\n    email: EmailStr\n    full_name: Optional[str]\n    created_at: datetime\n    is_active: bool = True\n\n    class Config:\n        from_attributes = True",
      "changes_summary": "Created Pydantic schemas for user registration"
    },
    {
      "path": "app/routers/users.py",
      "action": "create",
      "language": "python",
      "content": "from fastapi import APIRouter, HTTPException, status, Depends\nfrom sqlalchemy.orm import Session\nimport bcrypt\n\nfrom app.schemas.user import UserCreate, UserResponse\nfrom app.models.user import User\nfrom app.database import get_db\n\nrouter = APIRouter(prefix=\"/users\", tags=[\"users\"])\n\n\ndef hash_password(password: str) -> str:\n    \"\"\"Hash a password using bcrypt.\"\"\"\n    salt = bcrypt.gensalt()\n    return bcrypt.hashpw(password.encode(), salt).decode()\n\n\ndef verify_password(plain_password: str, hashed_password: str) -> bool:\n    \"\"\"Verify a password against its hash.\"\"\"\n    return bcrypt.checkpw(\n        plain_password.encode(),\n        hashed_password.encode()\n    )\n\n\n@router.post(\n    \"/register\",\n    response_model=UserResponse,\n    status_code=status.HTTP_201_CREATED,\n    summary=\"Register a new user\",\n    responses={\n        201: {\"description\": \"User created successfully\"},\n        400: {\"description\": \"Invalid input\"},\n        409: {\"description\": \"Email already registered\"}\n    }\n)\nasync def register_user(\n    user_data: UserCreate,\n    db: Session = Depends(get_db)\n) -> UserResponse:\n    \"\"\"Register a new user with email and password.\n    \n    - **email**: Valid email address (must be unique)\n    - **password**: Minimum 8 characters\n    - **full_name**: Optional display name\n    \"\"\"\n    # Check if email already exists\n    existing_user = db.query(User).filter(\n        User.email == user_data.email\n    ).first()\n    \n    if existing_user:\n        raise HTTPException(\n            status_code=status.HTTP_409_CONFLICT,\n            detail=\"Email already registered\"\n        )\n    \n    # Create new user\n    hashed_password = hash_password(user_data.password)\n    \n    new_user = User(\n        email=user_data.email,\n        hashed_password=hashed_password,\n        full_name=user_data.full_name\n    )\n    \n    db.add(new_user)\n    db.commit()\n    db.refresh(new_user)\n    \n    return UserResponse.model_validate(new_user)",
      "changes_summary": "Created user registration endpoint with validation and error handling"
    },
    {
      "path": "app/models/user.py",
      "action": "create",
      "language": "python",
      "content": "from sqlalchemy import Column, String, Boolean, DateTime\nfrom sqlalchemy.sql import func\nimport uuid\n\nfrom app.database import Base\n\n\nclass User(Base):\n    \"\"\"User database model.\"\"\"\n    \n    __tablename__ = \"users\"\n    \n    id = Column(\n        String(36),\n        primary_key=True,\n        default=lambda: str(uuid.uuid4())\n    )\n    email = Column(String(255), unique=True, index=True, nullable=False)\n    hashed_password = Column(String(255), nullable=False)\n    full_name = Column(String(100), nullable=True)\n    is_active = Column(Boolean, default=True)\n    created_at = Column(\n        DateTime(timezone=True),\n        server_default=func.now()\n    )\n    updated_at = Column(\n        DateTime(timezone=True),\n        onupdate=func.now()\n    )",
      "changes_summary": "Created SQLAlchemy User model"
    }
  ],
  "dependencies": [
    {
      "name": "fastapi",
      "version": ">=0.100.0",
      "dev": false
    },
    {
      "name": "pydantic[email]",
      "version": ">=2.0.0",
      "dev": false
    },
    {
      "name": "bcrypt",
      "version": ">=4.0.0",
      "dev": false
    },
    {
      "name": "sqlalchemy",
      "version": ">=2.0.0",
      "dev": false
    }
  ],
  "notes": [
    "Password is hashed using bcrypt with automatic salt generation",
    "Email validation is handled by Pydantic's EmailStr",
    "UUID is used for user IDs to prevent enumeration attacks",
    "Database session is injected via FastAPI dependency"
  ],
  "test_suggestions": [
    "Test successful registration with valid data",
    "Test registration with invalid email format",
    "Test registration with duplicate email (409 response)",
    "Test registration with short password (validation error)",
    "Test password is properly hashed (not stored in plain text)"
  ]
}
```

## 고급 기능

### 컨텍스트 인식 코드 생성

```python
class ContextAwareCodeGenerator:
    """프로젝트 컨텍스트를 고려한 코드 생성"""

    async def generate_with_context(
        self,
        task: CodingTask,
        project: ProjectContext
    ) -> CodeOutput:
        """컨텍스트 인식 코드 생성"""

        # 프로젝트 스타일 분석
        style_guide = await self._analyze_project_style(project)

        # 기존 패턴 학습
        patterns = await self._extract_patterns(project)

        # 관련 코드 검색
        relevant_code = await self._find_relevant_code(task, project)

        # 컨텍스트 주입 프롬프트 생성
        prompt = self._build_contextual_prompt(
            task,
            style_guide,
            patterns,
            relevant_code
        )

        return await self._generate(prompt)

    async def _analyze_project_style(
        self,
        project: ProjectContext
    ) -> StyleGuide:
        """프로젝트 코딩 스타일 분석"""

        sample_files = project.get_sample_files(count=5)

        analysis_prompt = f"""
        Analyze the coding style of this project based on these sample files:

        {self._format_files(sample_files)}

        Extract:
        1. Naming conventions
        2. Comment style
        3. Error handling patterns
        4. Import organization
        5. Type annotation usage
        """

        response = await self.llm.generate(analysis_prompt)
        return StyleGuide.from_analysis(response)
```

### 반복적 개선

```python
class IterativeCodeImprover:
    """반복적 코드 개선"""

    async def improve_iteratively(
        self,
        initial_code: CodeOutput,
        feedback: ReviewFeedback,
        max_iterations: int = 3
    ) -> CodeOutput:
        """피드백 기반 반복 개선"""

        current_code = initial_code

        for iteration in range(max_iterations):
            # 개선 필요 여부 확인
            if feedback.is_approved:
                break

            # 피드백 기반 수정
            improvement_prompt = self._build_improvement_prompt(
                current_code,
                feedback
            )

            improved_code = await self.coder.generate(improvement_prompt)

            # 개선 검증
            new_feedback = await self.reviewer.review(improved_code)

            current_code = improved_code
            feedback = new_feedback

        return current_code
```
