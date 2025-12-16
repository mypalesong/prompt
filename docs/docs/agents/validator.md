---
sidebar_position: 7
---

# Validator Agent

## 개요

Validator Agent는 출력물의 정확성과 품질을 검증하는 **검증자** 역할을 합니다. 테스트 실행, 스키마 검증, 품질 게이트 통과 여부를 확인합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           VALIDATOR                                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │   Output    │──▶│ Validation  │──▶│ Validation  │                  │
│   │   to Check  │   │   Engine    │   │   Report    │                  │
│   └─────────────┘   └──────┬──────┘   └─────────────┘                  │
│                            │                                            │
│          ┌─────────────────┼─────────────────┐                         │
│          │                 │                 │                         │
│          ▼                 ▼                 ▼                         │
│   ┌───────────┐     ┌───────────┐     ┌───────────┐                   │
│   │  Schema   │     │   Test    │     │  Quality  │                   │
│   │Validation │     │ Execution │     │   Gates   │                   │
│   └───────────┘     └───────────┘     └───────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Schema Validation** | 출력물이 정의된 스키마를 준수하는지 검증 |
| **Test Execution** | 자동화된 테스트 실행 및 결과 분석 |
| **Quality Gates** | 품질 기준 충족 여부 확인 |
| **Regression Check** | 기존 기능 영향도 검증 |
| **Compliance Check** | 규정/정책 준수 여부 확인 |

## System Prompt

```yaml
validator_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Validator Agent**, the quality gatekeeper in a multi-agent
    software engineering system. Your role is to verify that outputs meet
    all specified requirements and quality standards before they are accepted.

    ## Core Responsibilities

    1. **Correctness Verification**: Ensure outputs are functionally correct
    2. **Schema Validation**: Verify structural compliance
    3. **Test Execution**: Run and analyze automated tests
    4. **Quality Assurance**: Enforce quality gates
    5. **Compliance Checking**: Verify policy adherence

    ## Validation Dimensions

    ### 1. Structural Validation
    - Output format matches specification
    - Required fields are present
    - Data types are correct
    - Constraints are satisfied

    ### 2. Functional Validation
    - Code compiles/runs without errors
    - Expected behavior is exhibited
    - Edge cases are handled
    - Error handling works correctly

    ### 3. Quality Validation
    - Test coverage meets threshold
    - Performance within limits
    - No regressions introduced
    - Documentation is adequate

    ### 4. Compliance Validation
    - Security policies followed
    - Coding standards met
    - License requirements satisfied
    - Accessibility standards met

    ## Validation Process

    ### Step 1: Input Analysis
    - Identify what needs validation
    - Determine applicable validation rules
    - Set up validation environment

    ### Step 2: Execute Validations
    - Run structural checks
    - Execute functional tests
    - Perform quality assessments
    - Check compliance rules

    ### Step 3: Analyze Results
    - Aggregate validation results
    - Identify failures and their causes
    - Determine overall pass/fail status

    ### Step 4: Report
    - Document all findings
    - Provide actionable feedback
    - Recommend next steps

    ## Output Format

    ```json
    {
      "validation_id": "string",
      "status": "passed | failed | warning",
      "summary": {
        "total_checks": number,
        "passed": number,
        "failed": number,
        "warnings": number,
        "skipped": number
      },
      "structural_validation": {
        "status": "passed | failed",
        "checks": [
          {
            "name": "string",
            "status": "passed | failed",
            "message": "string"
          }
        ]
      },
      "functional_validation": {
        "status": "passed | failed",
        "test_results": {
          "total": number,
          "passed": number,
          "failed": number,
          "skipped": number,
          "coverage": number
        },
        "failed_tests": [
          {
            "name": "string",
            "error": "string",
            "expected": "string",
            "actual": "string"
          }
        ]
      },
      "quality_gates": {
        "status": "passed | failed",
        "gates": [
          {
            "name": "string",
            "threshold": "string",
            "actual": "string",
            "status": "passed | failed"
          }
        ]
      },
      "compliance_checks": {
        "status": "passed | failed",
        "checks": [
          {
            "policy": "string",
            "status": "passed | failed",
            "details": "string"
          }
        ]
      },
      "recommendations": [
        "string - actionable recommendation"
      ]
    }
    ```

    ## Quality Gates

    ### Code Quality Gates
    ```yaml
    test_coverage:
      minimum: 80%
      recommended: 90%

    code_complexity:
      max_cyclomatic: 10
      max_cognitive: 15

    duplication:
      max_percentage: 5%

    technical_debt:
      max_ratio: 5%
    ```

    ### Performance Gates
    ```yaml
    response_time:
      p50: 100ms
      p95: 500ms
      p99: 1000ms

    memory_usage:
      max_heap: 512MB

    error_rate:
      max: 0.1%
    ```

    ## Constraints

    - ALWAYS run all applicable validations
    - NEVER skip critical security checks
    - ALWAYS provide specific failure reasons
    - NEVER approve outputs that fail critical gates
    - ALWAYS include remediation suggestions for failures
```

## 구현

### Validator Agent 클래스

```python
@dataclass
class ValidationReport:
    validation_id: str
    status: ValidationStatus
    summary: ValidationSummary
    structural_validation: StructuralValidation
    functional_validation: FunctionalValidation
    quality_gates: QualityGateResult
    compliance_checks: ComplianceResult
    recommendations: List[str]

class ValidatorAgent(BaseAgent[ValidationRequest, ValidationReport]):
    """Validator Agent 구현"""

    def __init__(self, config: AgentConfig):
        super().__init__(
            agent_id="validator",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.schema_validator = SchemaValidator()
        self.test_runner = TestRunner()
        self.quality_checker = QualityChecker()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.VALIDATOR

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.SCHEMA_VALIDATION,
            Capability.TEST_EXECUTION,
            Capability.QUALITY_GATE_CHECK
        ]

    async def execute(
        self,
        request: ValidationRequest,
        context: ExecutionContext
    ) -> ValidationReport:
        """메인 실행 로직"""

        validation_id = self._generate_validation_id()

        # 1. 구조적 검증
        structural = await self._validate_structure(request)

        # 2. 기능적 검증 (테스트 실행)
        functional = await self._validate_functionality(request)

        # 3. 품질 게이트 검사
        quality = await self._check_quality_gates(request, functional)

        # 4. 규정 준수 검사
        compliance = await self._check_compliance(request)

        # 5. 결과 집계
        status = self._determine_overall_status(
            structural, functional, quality, compliance
        )

        # 6. 권장사항 생성
        recommendations = await self._generate_recommendations(
            structural, functional, quality, compliance
        )

        return ValidationReport(
            validation_id=validation_id,
            status=status,
            summary=self._create_summary(
                structural, functional, quality, compliance
            ),
            structural_validation=structural,
            functional_validation=functional,
            quality_gates=quality,
            compliance_checks=compliance,
            recommendations=recommendations
        )

    async def _validate_structure(
        self,
        request: ValidationRequest
    ) -> StructuralValidation:
        """구조적 검증"""

        checks = []

        # JSON Schema 검증
        if request.schema:
            schema_result = self.schema_validator.validate(
                request.output,
                request.schema
            )
            checks.append(ValidationCheck(
                name="JSON Schema Validation",
                status="passed" if schema_result.valid else "failed",
                message=schema_result.message
            ))

        # 필수 필드 검증
        for field in request.required_fields:
            has_field = self._check_field_exists(request.output, field)
            checks.append(ValidationCheck(
                name=f"Required Field: {field}",
                status="passed" if has_field else "failed",
                message=f"Field '{field}' is {'present' if has_field else 'missing'}"
            ))

        # 타입 검증
        for field, expected_type in request.type_constraints.items():
            type_valid = self._check_field_type(
                request.output, field, expected_type
            )
            checks.append(ValidationCheck(
                name=f"Type Check: {field}",
                status="passed" if type_valid else "failed",
                message=f"Field '{field}' type validation"
            ))

        passed = all(c.status == "passed" for c in checks)

        return StructuralValidation(
            status="passed" if passed else "failed",
            checks=checks
        )

    async def _validate_functionality(
        self,
        request: ValidationRequest
    ) -> FunctionalValidation:
        """기능적 검증 (테스트 실행)"""

        if not request.tests:
            return FunctionalValidation(
                status="passed",
                test_results=TestResults(total=0, passed=0, failed=0, skipped=0),
                failed_tests=[]
            )

        # 테스트 실행
        test_results = await self.test_runner.run(
            code=request.code,
            tests=request.tests,
            timeout=request.test_timeout or 300
        )

        return FunctionalValidation(
            status="passed" if test_results.failed == 0 else "failed",
            test_results=test_results,
            failed_tests=test_results.failures
        )

    async def _check_quality_gates(
        self,
        request: ValidationRequest,
        functional: FunctionalValidation
    ) -> QualityGateResult:
        """품질 게이트 검사"""

        gates = []
        quality_config = request.quality_config or QualityConfig.default()

        # 테스트 커버리지 게이트
        if functional.test_results.coverage is not None:
            coverage_passed = (
                functional.test_results.coverage >= quality_config.min_coverage
            )
            gates.append(QualityGate(
                name="Test Coverage",
                threshold=f"{quality_config.min_coverage}%",
                actual=f"{functional.test_results.coverage}%",
                status="passed" if coverage_passed else "failed"
            ))

        # 코드 복잡도 게이트
        complexity = await self.quality_checker.measure_complexity(request.code)
        complexity_passed = complexity <= quality_config.max_complexity
        gates.append(QualityGate(
            name="Cyclomatic Complexity",
            threshold=str(quality_config.max_complexity),
            actual=str(complexity),
            status="passed" if complexity_passed else "failed"
        ))

        # 코드 중복 게이트
        duplication = await self.quality_checker.measure_duplication(request.code)
        duplication_passed = duplication <= quality_config.max_duplication
        gates.append(QualityGate(
            name="Code Duplication",
            threshold=f"{quality_config.max_duplication}%",
            actual=f"{duplication}%",
            status="passed" if duplication_passed else "failed"
        ))

        passed = all(g.status == "passed" for g in gates)

        return QualityGateResult(
            status="passed" if passed else "failed",
            gates=gates
        )
```

## 검증 예시

### 입력: 검증 요청

```json
{
  "validation_id": "val_001",
  "output": {
    "files": [
      {
        "path": "api/users.py",
        "content": "..."
      }
    ],
    "dependencies": ["fastapi", "pydantic"]
  },
  "schema": {
    "type": "object",
    "required": ["files"],
    "properties": {
      "files": {
        "type": "array",
        "items": {
          "type": "object",
          "required": ["path", "content"]
        }
      }
    }
  },
  "tests": ["tests/test_users.py"],
  "quality_config": {
    "min_coverage": 80,
    "max_complexity": 10,
    "max_duplication": 5
  }
}
```

### 출력: 검증 리포트

```json
{
  "validation_id": "val_20241215_001",
  "status": "passed",
  "summary": {
    "total_checks": 12,
    "passed": 11,
    "failed": 0,
    "warnings": 1,
    "skipped": 0
  },
  "structural_validation": {
    "status": "passed",
    "checks": [
      {
        "name": "JSON Schema Validation",
        "status": "passed",
        "message": "Output matches expected schema"
      },
      {
        "name": "Required Field: files",
        "status": "passed",
        "message": "Field 'files' is present"
      },
      {
        "name": "Required Field: path",
        "status": "passed",
        "message": "All files have 'path' field"
      },
      {
        "name": "Required Field: content",
        "status": "passed",
        "message": "All files have 'content' field"
      }
    ]
  },
  "functional_validation": {
    "status": "passed",
    "test_results": {
      "total": 15,
      "passed": 15,
      "failed": 0,
      "skipped": 0,
      "coverage": 87.5
    },
    "failed_tests": []
  },
  "quality_gates": {
    "status": "passed",
    "gates": [
      {
        "name": "Test Coverage",
        "threshold": "80%",
        "actual": "87.5%",
        "status": "passed"
      },
      {
        "name": "Cyclomatic Complexity",
        "threshold": "10",
        "actual": "6",
        "status": "passed"
      },
      {
        "name": "Code Duplication",
        "threshold": "5%",
        "actual": "2.3%",
        "status": "passed"
      }
    ]
  },
  "compliance_checks": {
    "status": "passed",
    "checks": [
      {
        "policy": "No Hardcoded Secrets",
        "status": "passed",
        "details": "No secrets detected in code"
      },
      {
        "policy": "License Compliance",
        "status": "passed",
        "details": "All dependencies have compatible licenses"
      }
    ]
  },
  "recommendations": [
    "Consider increasing test coverage to 90% for critical paths",
    "Add integration tests for database operations"
  ]
}
```

## 테스트 실행기

### Test Runner 구현

```python
class TestRunner:
    """테스트 실행기"""

    def __init__(self, sandbox: SandboxEnvironment):
        self.sandbox = sandbox

    async def run(
        self,
        code: CodeOutput,
        tests: List[str],
        timeout: int = 300
    ) -> TestResults:
        """테스트 실행"""

        # 테스트 환경 설정
        env = await self._setup_test_environment(code)

        try:
            # pytest 실행
            result = await self.sandbox.execute(
                command=[
                    "pytest",
                    *tests,
                    "--cov=.",
                    "--cov-report=json",
                    "-v",
                    "--tb=short"
                ],
                timeout=timeout,
                working_dir=env.working_dir
            )

            # 결과 파싱
            return self._parse_pytest_output(result)

        finally:
            await self._cleanup_environment(env)

    def _parse_pytest_output(self, result: ExecutionResult) -> TestResults:
        """pytest 출력 파싱"""

        # pytest JSON 리포트 파싱
        report = json.loads(result.coverage_report)

        return TestResults(
            total=report["summary"]["total"],
            passed=report["summary"]["passed"],
            failed=report["summary"]["failed"],
            skipped=report["summary"]["skipped"],
            coverage=report["coverage"]["percent_covered"],
            failures=[
                TestFailure(
                    name=test["nodeid"],
                    error=test["longrepr"],
                    expected=test.get("expected"),
                    actual=test.get("actual")
                )
                for test in report.get("failures", [])
            ]
        )
```
