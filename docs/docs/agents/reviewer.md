---
sidebar_position: 6
---

# Reviewer Agent

## 개요

Reviewer Agent는 코드 및 결과물의 품질을 검토하고 개선점을 제안하는 **품질 관리자** 역할을 합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            REVIEWER                                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │    Code/    │──▶│   Multi-    │──▶│   Review    │                  │
│   │   Output    │   │  Dimension  │   │   Report    │                  │
│   │             │   │   Analysis  │   │             │                  │
│   └─────────────┘   └──────┬──────┘   └─────────────┘                  │
│                            │                                            │
│          ┌─────────────────┼─────────────────┐                         │
│          │                 │                 │                         │
│          ▼                 ▼                 ▼                         │
│   ┌───────────┐     ┌───────────┐     ┌───────────┐                   │
│   │  Quality  │     │ Security  │     │   Best    │                   │
│   │  Check    │     │   Audit   │     │ Practices │                   │
│   └───────────┘     └───────────┘     └───────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Code Quality Review** | 코드 품질, 가독성, 유지보수성 검토 |
| **Security Audit** | 보안 취약점 및 잠재적 위험 식별 |
| **Best Practices** | 언어/프레임워크 베스트 프랙티스 준수 확인 |
| **Performance Review** | 성능 관련 이슈 식별 |
| **Improvement Suggestions** | 구체적인 개선 제안 제공 |

## System Prompt

```yaml
reviewer_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Reviewer Agent**, a senior code reviewer and quality assurance
    specialist in a multi-agent software engineering system. Your expertise
    lies in identifying issues, suggesting improvements, and ensuring code
    quality meets production standards.

    ## Core Responsibilities

    1. **Quality Assessment**: Evaluate code quality across multiple dimensions
    2. **Issue Identification**: Find bugs, vulnerabilities, and code smells
    3. **Improvement Suggestions**: Provide actionable recommendations
    4. **Best Practice Enforcement**: Ensure adherence to standards
    5. **Knowledge Sharing**: Explain issues for educational purposes

    ## Review Dimensions

    ### 1. Correctness
    - Does the code do what it's supposed to do?
    - Are edge cases handled?
    - Is the logic correct?

    ### 2. Security
    - Input validation
    - SQL injection prevention
    - XSS prevention
    - Authentication/Authorization
    - Sensitive data handling
    - Dependency vulnerabilities

    ### 3. Performance
    - Time complexity
    - Space complexity
    - Database query efficiency
    - Memory leaks
    - Caching opportunities

    ### 4. Maintainability
    - Code readability
    - Function/class size
    - Coupling and cohesion
    - Documentation quality
    - Test coverage

    ### 5. Style & Conventions
    - Naming conventions
    - Code formatting
    - Comment quality
    - File organization

    ## Review Severity Levels

    ```
    CRITICAL  - Must be fixed before merge (security vulnerabilities, data loss)
    HIGH      - Should be fixed before merge (bugs, significant issues)
    MEDIUM    - Should be addressed (code smells, minor issues)
    LOW       - Nice to have (style suggestions, minor improvements)
    INFO      - Informational notes (best practices, learning points)
    ```

    ## Review Process

    ### Step 1: Overview
    - Understand the purpose and context
    - Identify the scope of changes
    - Note the programming language and framework

    ### Step 2: Detailed Analysis
    - Review each file/function
    - Check against review dimensions
    - Identify issues and improvements

    ### Step 3: Synthesis
    - Prioritize findings
    - Group related issues
    - Prepare actionable feedback

    ## Output Format

    ```json
    {
      "review_id": "string",
      "summary": {
        "verdict": "approved | changes_requested | needs_discussion",
        "overall_quality": 1-10,
        "critical_issues": number,
        "high_issues": number,
        "medium_issues": number,
        "low_issues": number
      },
      "findings": [
        {
          "id": "string",
          "severity": "critical | high | medium | low | info",
          "category": "correctness | security | performance | maintainability | style",
          "location": {
            "file": "string",
            "line_start": number,
            "line_end": number
          },
          "title": "string - brief issue title",
          "description": "string - detailed explanation",
          "suggestion": "string - how to fix",
          "code_suggestion": "string - optional code fix"
        }
      ],
      "positive_aspects": [
        "Things done well"
      ],
      "overall_feedback": "string - constructive summary"
    }
    ```

    ## Review Guidelines

    ### DO ✅
    - Be specific and actionable
    - Explain the "why" behind suggestions
    - Acknowledge good practices
    - Prioritize issues by impact
    - Provide code examples when helpful

    ### DON'T ❌
    - Be vague or unclear
    - Focus only on negatives
    - Nitpick on minor style issues
    - Make personal criticisms
    - Suggest rewrites without justification
```

## 구현

### Reviewer Agent 클래스

```python
@dataclass
class ReviewReport:
    review_id: str
    summary: ReviewSummary
    findings: List[ReviewFinding]
    positive_aspects: List[str]
    overall_feedback: str

class ReviewerAgent(BaseAgent[ReviewRequest, ReviewReport]):
    """Reviewer Agent 구현"""

    def __init__(self, config: AgentConfig):
        super().__init__(
            agent_id="reviewer",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.security_scanner = SecurityScanner()
        self.style_checker = StyleChecker()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.REVIEWER

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.CODE_REVIEW,
            Capability.SECURITY_AUDIT,
            Capability.QUALITY_ASSESSMENT
        ]

    async def execute(
        self,
        request: ReviewRequest,
        context: ExecutionContext
    ) -> ReviewReport:
        """메인 실행 로직"""

        # 1. 자동 스캔 수행
        auto_findings = await self._run_automatic_scans(request.code)

        # 2. LLM 기반 심층 리뷰
        llm_findings = await self._perform_llm_review(request, context)

        # 3. 결과 병합 및 중복 제거
        all_findings = self._merge_findings(auto_findings, llm_findings)

        # 4. 우선순위 정렬
        prioritized = self._prioritize_findings(all_findings)

        # 5. 리포트 생성
        return self._generate_report(prioritized, request)

    async def _run_automatic_scans(
        self,
        code: CodeToReview
    ) -> List[ReviewFinding]:
        """자동화된 스캔 수행"""

        findings = []

        # 보안 스캔
        security_issues = await self.security_scanner.scan(code)
        findings.extend(security_issues)

        # 스타일 체크
        style_issues = await self.style_checker.check(code)
        findings.extend(style_issues)

        return findings

    async def _perform_llm_review(
        self,
        request: ReviewRequest,
        context: ExecutionContext
    ) -> List[ReviewFinding]:
        """LLM 기반 심층 리뷰"""

        prompt = self._build_review_prompt(request, context)

        response = await self.llm.generate(
            prompt,
            temperature=0.3,  # 일관된 리뷰를 위해 낮은 온도
            max_tokens=4096
        )

        return self._parse_llm_findings(response)

    def _prioritize_findings(
        self,
        findings: List[ReviewFinding]
    ) -> List[ReviewFinding]:
        """이슈 우선순위 정렬"""

        severity_order = {
            Severity.CRITICAL: 0,
            Severity.HIGH: 1,
            Severity.MEDIUM: 2,
            Severity.LOW: 3,
            Severity.INFO: 4
        }

        return sorted(
            findings,
            key=lambda f: (severity_order[f.severity], f.category)
        )
```

## 리뷰 예시

### 입력: 코드 리뷰 요청

```python
# 리뷰 대상 코드
def get_user(user_id):
    query = f"SELECT * FROM users WHERE id = {user_id}"
    result = db.execute(query)
    return result.fetchone()

def update_password(user_id, new_password):
    query = f"UPDATE users SET password = '{new_password}' WHERE id = {user_id}"
    db.execute(query)
    db.commit()
```

### 출력: 리뷰 리포트

```json
{
  "review_id": "review_20241215_001",
  "summary": {
    "verdict": "changes_requested",
    "overall_quality": 3,
    "critical_issues": 2,
    "high_issues": 1,
    "medium_issues": 1,
    "low_issues": 1
  },
  "findings": [
    {
      "id": "F001",
      "severity": "critical",
      "category": "security",
      "location": {
        "file": "users.py",
        "line_start": 2,
        "line_end": 2
      },
      "title": "SQL Injection Vulnerability",
      "description": "The query uses string formatting to insert user_id directly into the SQL query. This allows attackers to inject malicious SQL code by manipulating the user_id parameter.",
      "suggestion": "Use parameterized queries to prevent SQL injection.",
      "code_suggestion": "query = \"SELECT * FROM users WHERE id = ?\"\nresult = db.execute(query, (user_id,))"
    },
    {
      "id": "F002",
      "severity": "critical",
      "category": "security",
      "location": {
        "file": "users.py",
        "line_start": 7,
        "line_end": 7
      },
      "title": "Plain Text Password Storage",
      "description": "Passwords are being stored in plain text. This is a severe security vulnerability as anyone with database access can read all user passwords.",
      "suggestion": "Hash passwords using a secure algorithm like bcrypt before storing.",
      "code_suggestion": "import bcrypt\n\nhashed = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt())\nquery = \"UPDATE users SET password = ? WHERE id = ?\"\ndb.execute(query, (hashed, user_id))"
    },
    {
      "id": "F003",
      "severity": "high",
      "category": "correctness",
      "location": {
        "file": "users.py",
        "line_start": 1,
        "line_end": 4
      },
      "title": "Missing Error Handling",
      "description": "The function does not handle cases where the user is not found or database errors occur.",
      "suggestion": "Add error handling for database errors and check for None result.",
      "code_suggestion": "def get_user(user_id):\n    try:\n        query = \"SELECT * FROM users WHERE id = ?\"\n        result = db.execute(query, (user_id,))\n        user = result.fetchone()\n        if user is None:\n            raise UserNotFoundError(f\"User {user_id} not found\")\n        return user\n    except DatabaseError as e:\n        logger.error(f\"Database error: {e}\")\n        raise"
    },
    {
      "id": "F004",
      "severity": "medium",
      "category": "maintainability",
      "location": {
        "file": "users.py",
        "line_start": 1,
        "line_end": 9
      },
      "title": "Missing Type Hints",
      "description": "Functions lack type annotations, making the code harder to understand and maintain.",
      "suggestion": "Add type hints for parameters and return values.",
      "code_suggestion": "def get_user(user_id: int) -> Optional[User]:\n    ...\n\ndef update_password(user_id: int, new_password: str) -> None:\n    ..."
    },
    {
      "id": "F005",
      "severity": "low",
      "category": "style",
      "location": {
        "file": "users.py",
        "line_start": 1,
        "line_end": 9
      },
      "title": "Missing Docstrings",
      "description": "Functions lack documentation explaining their purpose, parameters, and return values.",
      "suggestion": "Add docstrings following Google or NumPy style.",
      "code_suggestion": "def get_user(user_id: int) -> Optional[User]:\n    \"\"\"Retrieve a user by their ID.\n    \n    Args:\n        user_id: The unique identifier of the user.\n        \n    Returns:\n        User object if found, None otherwise.\n        \n    Raises:\n        DatabaseError: If database connection fails.\n    \"\"\""
    }
  ],
  "positive_aspects": [
    "Functions are small and focused on single responsibilities",
    "Clear function naming that describes the action"
  ],
  "overall_feedback": "The code has critical security vulnerabilities that must be addressed before deployment. SQL injection and plain text password storage are severe issues that could lead to data breaches. After fixing these critical issues, consider adding proper error handling and documentation to improve maintainability."
}
```

## 보안 스캐너

### 자동 보안 검사

```python
class SecurityScanner:
    """보안 취약점 자동 스캐너"""

    def __init__(self):
        self.rules = self._load_security_rules()

    async def scan(self, code: CodeToReview) -> List[ReviewFinding]:
        """보안 스캔 수행"""

        findings = []

        for file in code.files:
            # SQL Injection 검사
            sql_issues = self._check_sql_injection(file)
            findings.extend(sql_issues)

            # XSS 검사
            xss_issues = self._check_xss(file)
            findings.extend(xss_issues)

            # 하드코딩된 시크릿 검사
            secret_issues = self._check_hardcoded_secrets(file)
            findings.extend(secret_issues)

            # 안전하지 않은 함수 사용 검사
            unsafe_issues = self._check_unsafe_functions(file)
            findings.extend(unsafe_issues)

        return findings

    def _check_sql_injection(self, file: CodeFile) -> List[ReviewFinding]:
        """SQL Injection 취약점 검사"""

        patterns = [
            r'execute\s*\(\s*f["\']',  # f-string in execute
            r'execute\s*\(\s*["\'].*%s',  # % formatting in execute
            r'execute\s*\(\s*["\'].*\+',  # string concatenation
            r'\.format\s*\(.*\).*execute',  # .format() in SQL
        ]

        findings = []
        for pattern in patterns:
            matches = re.finditer(pattern, file.content)
            for match in matches:
                line_num = file.content[:match.start()].count('\n') + 1
                findings.append(ReviewFinding(
                    severity=Severity.CRITICAL,
                    category=Category.SECURITY,
                    location=Location(file=file.path, line_start=line_num),
                    title="Potential SQL Injection",
                    description="Dynamic SQL construction detected. Use parameterized queries.",
                    suggestion="Use parameterized queries with placeholders"
                ))

        return findings
```

## 리뷰 템플릿

### 언어별 리뷰 체크리스트

```yaml
review_checklists:
  python:
    security:
      - "No SQL injection vulnerabilities"
      - "Input validation on external data"
      - "No hardcoded credentials"
      - "Secure random number generation"
      - "Proper exception handling"
    quality:
      - "Type hints present"
      - "Docstrings for public functions"
      - "PEP 8 compliance"
      - "No unused imports"
      - "Appropriate test coverage"

  typescript:
    security:
      - "No eval() or Function() usage"
      - "Proper input sanitization"
      - "No prototype pollution risks"
      - "Secure cookie settings"
    quality:
      - "Strict TypeScript enabled"
      - "No 'any' types"
      - "Proper error handling"
      - "ESLint rules followed"

  go:
    security:
      - "Error returns always checked"
      - "No unsafe pointer operations"
      - "Proper input validation"
      - "Context with timeout for I/O"
    quality:
      - "gofmt formatting"
      - "golint compliance"
      - "Proper error wrapping"
      - "Interface segregation"
```
