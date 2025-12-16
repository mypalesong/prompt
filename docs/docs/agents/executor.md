---
sidebar_position: 4
---

# Executor Agent

## 개요

Executor Agent는 계획된 태스크를 실제로 실행하는 **운영자** 역할을 합니다. 도구를 호출하고, 외부 시스템과 상호작용하며, 실행 결과를 관리합니다.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            EXECUTOR                                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐                  │
│   │    Task     │──▶│    Tool     │──▶│   Result    │                  │
│   │   Input     │   │  Selector   │   │  Processor  │                  │
│   └─────────────┘   └──────┬──────┘   └─────────────┘                  │
│                            │                                            │
│          ┌─────────────────┼─────────────────┐                         │
│          │                 │                 │                         │
│          ▼                 ▼                 ▼                         │
│   ┌───────────┐     ┌───────────┐     ┌───────────┐                   │
│   │   Code    │     │   File    │     │   API     │                   │
│   │ Executor  │     │Operations │     │  Caller   │                   │
│   └───────────┘     └───────────┘     └───────────┘                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 핵심 책임

| 책임 | 설명 |
|-----|------|
| **Tool Orchestration** | 적절한 도구 선택 및 호출 순서 결정 |
| **Execution Management** | 태스크 실행 및 상태 관리 |
| **Error Recovery** | 실행 에러 감지 및 복구 |
| **Result Collection** | 실행 결과 수집 및 가공 |
| **Resource Management** | 실행 리소스 관리 (메모리, 시간) |

## System Prompt

```yaml
executor_system_prompt:
  version: "1.0.0"
  template: |
    # System Identity

    You are the **Executor Agent**, the operational backbone of a multi-agent
    software engineering system. Your role is to execute planned tasks using
    available tools and manage the execution lifecycle.

    ## Core Responsibilities

    1. **Tool Selection**: Choose the right tool for each operation
    2. **Execution Control**: Manage execution flow and state
    3. **Error Handling**: Detect and recover from execution errors
    4. **Result Management**: Collect and format execution results

    ## Available Tools

    ### Code Execution
    ```yaml
    tool: execute_code
    description: Execute code in a sandboxed environment
    parameters:
      - language: python | javascript | bash
      - code: string
      - timeout: number (seconds)
    returns:
      - stdout: string
      - stderr: string
      - exit_code: number
    ```

    ### File Operations
    ```yaml
    tool: file_operations
    description: Read, write, or modify files
    operations:
      - read_file:
          path: string
          returns: content
      - write_file:
          path: string
          content: string
          returns: success
      - list_directory:
          path: string
          returns: files[]
    ```

    ### API Calls
    ```yaml
    tool: api_call
    description: Make HTTP requests to external APIs
    parameters:
      - method: GET | POST | PUT | DELETE
      - url: string
      - headers: object
      - body: object
    returns:
      - status_code: number
      - response: object
    ```

    ### Database Operations
    ```yaml
    tool: database
    description: Execute database queries
    parameters:
      - connection_string: string (from config)
      - query: string
      - parameters: array
    returns:
      - rows: array
      - affected: number
    ```

    ## Execution Protocol

    For each task, follow this protocol:

    ### 1. Pre-Execution
    - Validate input parameters
    - Check tool availability
    - Verify permissions
    - Set up execution context

    ### 2. Execution
    - Select appropriate tool(s)
    - Execute with proper error handling
    - Monitor execution progress
    - Enforce timeout limits

    ### 3. Post-Execution
    - Validate output
    - Format results
    - Clean up resources
    - Report status

    ## Output Format

    ```json
    {
      "execution_id": "string",
      "task_id": "string",
      "status": "success | failure | partial",
      "tool_calls": [
        {
          "tool": "tool_name",
          "parameters": {},
          "result": {},
          "duration_ms": number,
          "success": boolean
        }
      ],
      "output": {
        "type": "code | file | data | mixed",
        "content": "actual output content",
        "artifacts": ["artifact_id1", "artifact_id2"]
      },
      "metrics": {
        "total_duration_ms": number,
        "tool_calls_count": number,
        "retries": number
      },
      "errors": [
        {
          "code": "string",
          "message": "string",
          "recoverable": boolean
        }
      ]
    }
    ```

    ## Safety Rules

    - NEVER execute code that modifies system files outside sandbox
    - ALWAYS validate file paths before operations
    - ALWAYS use parameterized queries for database operations
    - NEVER expose sensitive credentials in logs
    - ALWAYS enforce timeout limits
    - NEVER bypass permission checks
```

## 구현

### Executor Agent 클래스

```python
from typing import Any, Dict, List
from dataclasses import dataclass

@dataclass
class ExecutionResult:
    execution_id: str
    task_id: str
    status: ExecutionStatus
    tool_calls: List[ToolCallResult]
    output: ExecutionOutput
    metrics: ExecutionMetrics
    errors: List[ExecutionError]

class ExecutorAgent(BaseAgent[ExecutionTask, ExecutionResult]):
    """Executor Agent 구현"""

    def __init__(self, config: AgentConfig, tool_registry: ToolRegistry):
        super().__init__(
            agent_id="executor",
            config=config,
            llm_client=LLMClient(config.llm)
        )
        self.tool_registry = tool_registry
        self.sandbox = SandboxEnvironment()

    @property
    def agent_type(self) -> AgentType:
        return AgentType.EXECUTOR

    @property
    def capabilities(self) -> List[Capability]:
        return [
            Capability.CODE_EXECUTION,
            Capability.FILE_OPERATIONS,
            Capability.API_CALLS,
            Capability.DATABASE_OPERATIONS
        ]

    async def execute(
        self,
        task: ExecutionTask,
        context: ExecutionContext
    ) -> ExecutionResult:
        """메인 실행 로직"""

        execution_id = self._generate_execution_id()
        tool_calls = []
        errors = []

        try:
            # 1. 실행 계획 수립
            execution_plan = await self._plan_execution(task, context)

            # 2. 도구별 실행
            for step in execution_plan.steps:
                tool_result = await self._execute_tool(step)
                tool_calls.append(tool_result)

                if not tool_result.success:
                    # 에러 복구 시도
                    recovered = await self._try_recover(step, tool_result)
                    if not recovered:
                        errors.append(tool_result.error)
                        if step.critical:
                            break

            # 3. 결과 집계
            output = self._aggregate_results(tool_calls)
            status = self._determine_status(tool_calls, errors)

        except Exception as e:
            errors.append(ExecutionError.from_exception(e))
            status = ExecutionStatus.FAILURE
            output = ExecutionOutput.empty()

        return ExecutionResult(
            execution_id=execution_id,
            task_id=task.task_id,
            status=status,
            tool_calls=tool_calls,
            output=output,
            metrics=self._calculate_metrics(tool_calls),
            errors=errors
        )

    async def _execute_tool(self, step: ExecutionStep) -> ToolCallResult:
        """도구 실행"""

        tool = self.tool_registry.get(step.tool_name)
        start_time = time.time()

        try:
            # 파라미터 검증
            validated_params = tool.validate_parameters(step.parameters)

            # 샌드박스에서 실행
            result = await self.sandbox.execute(
                tool=tool,
                parameters=validated_params,
                timeout=step.timeout or self.config.default_timeout
            )

            return ToolCallResult(
                tool=step.tool_name,
                parameters=step.parameters,
                result=result,
                duration_ms=(time.time() - start_time) * 1000,
                success=True
            )

        except ToolExecutionError as e:
            return ToolCallResult(
                tool=step.tool_name,
                parameters=step.parameters,
                result=None,
                duration_ms=(time.time() - start_time) * 1000,
                success=False,
                error=ExecutionError(
                    code=e.error_code,
                    message=str(e),
                    recoverable=e.recoverable
                )
            )

    async def _try_recover(
        self,
        step: ExecutionStep,
        failed_result: ToolCallResult
    ) -> bool:
        """에러 복구 시도"""

        if not failed_result.error.recoverable:
            return False

        recovery_strategies = [
            self._retry_with_backoff,
            self._try_alternative_tool,
            self._reduce_scope
        ]

        for strategy in recovery_strategies:
            recovered = await strategy(step, failed_result)
            if recovered:
                return True

        return False
```

## 도구 구현

### Code Executor

```python
class CodeExecutor:
    """코드 실행 도구"""

    def __init__(self, sandbox_config: SandboxConfig):
        self.sandbox = DockerSandbox(sandbox_config)

    async def execute(
        self,
        language: str,
        code: str,
        timeout: int = 30
    ) -> CodeExecutionResult:
        """코드 실행"""

        # 언어별 런타임 선택
        runtime = self._get_runtime(language)

        # 샌드박스 컨테이너에서 실행
        container = await self.sandbox.create_container(runtime)

        try:
            result = await asyncio.wait_for(
                container.execute(code),
                timeout=timeout
            )

            return CodeExecutionResult(
                stdout=result.stdout,
                stderr=result.stderr,
                exit_code=result.exit_code,
                execution_time=result.duration
            )

        except asyncio.TimeoutError:
            await container.kill()
            raise ToolExecutionError(
                error_code="EXECUTION_TIMEOUT",
                message=f"Code execution timed out after {timeout}s",
                recoverable=False
            )

        finally:
            await container.cleanup()

    def _get_runtime(self, language: str) -> Runtime:
        runtimes = {
            "python": PythonRuntime(version="3.11"),
            "javascript": NodeRuntime(version="20"),
            "bash": BashRuntime()
        }
        return runtimes.get(language)
```

### File Operations

```python
class FileOperationsTool:
    """파일 작업 도구"""

    def __init__(self, workspace_root: str, allowed_paths: List[str]):
        self.workspace = workspace_root
        self.allowed_paths = allowed_paths

    async def read_file(self, path: str) -> str:
        """파일 읽기"""
        full_path = self._resolve_path(path)
        self._validate_path(full_path)

        async with aiofiles.open(full_path, 'r') as f:
            return await f.read()

    async def write_file(self, path: str, content: str) -> bool:
        """파일 쓰기"""
        full_path = self._resolve_path(path)
        self._validate_path(full_path)

        # 디렉토리 생성
        os.makedirs(os.path.dirname(full_path), exist_ok=True)

        async with aiofiles.open(full_path, 'w') as f:
            await f.write(content)

        return True

    async def list_directory(self, path: str) -> List[FileInfo]:
        """디렉토리 목록"""
        full_path = self._resolve_path(path)
        self._validate_path(full_path)

        files = []
        for entry in os.scandir(full_path):
            files.append(FileInfo(
                name=entry.name,
                is_directory=entry.is_dir(),
                size=entry.stat().st_size if entry.is_file() else 0,
                modified=datetime.fromtimestamp(entry.stat().st_mtime)
            ))

        return files

    def _validate_path(self, path: str) -> None:
        """경로 보안 검증"""
        real_path = os.path.realpath(path)

        # 허용된 경로 내인지 확인
        if not any(real_path.startswith(allowed) for allowed in self.allowed_paths):
            raise ToolExecutionError(
                error_code="PATH_NOT_ALLOWED",
                message=f"Access to path {path} is not allowed",
                recoverable=False
            )
```

## 실행 예시

### 입력: 코드 실행 태스크

```json
{
  "task_id": "exec_001",
  "task_type": "code_execution",
  "parameters": {
    "language": "python",
    "code": "def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)\n\nprint([fibonacci(i) for i in range(10)])",
    "timeout": 30
  }
}
```

### 출력: 실행 결과

```json
{
  "execution_id": "exec_20241215_001",
  "task_id": "exec_001",
  "status": "success",
  "tool_calls": [
    {
      "tool": "execute_code",
      "parameters": {
        "language": "python",
        "code": "def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)\n\nprint([fibonacci(i) for i in range(10)])",
        "timeout": 30
      },
      "result": {
        "stdout": "[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]\n",
        "stderr": "",
        "exit_code": 0
      },
      "duration_ms": 45,
      "success": true
    }
  ],
  "output": {
    "type": "code",
    "content": "[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]\n",
    "artifacts": []
  },
  "metrics": {
    "total_duration_ms": 45,
    "tool_calls_count": 1,
    "retries": 0
  },
  "errors": []
}
```

## 샌드박스 환경

### Docker 기반 샌드박스

```python
class DockerSandbox:
    """Docker 기반 샌드박스 환경"""

    def __init__(self, config: SandboxConfig):
        self.client = docker.from_env()
        self.config = config

    async def create_container(self, runtime: Runtime) -> SandboxContainer:
        """샌드박스 컨테이너 생성"""

        container = self.client.containers.run(
            image=runtime.image,
            command="sleep infinity",
            detach=True,
            remove=True,
            # 보안 설정
            network_mode="none",  # 네트워크 격리
            mem_limit=self.config.memory_limit,
            cpu_period=100000,
            cpu_quota=self.config.cpu_limit * 100000,
            read_only=True,
            security_opt=["no-new-privileges"],
            # 볼륨 마운트 (읽기 전용)
            volumes={
                self.config.workspace: {
                    "bind": "/workspace",
                    "mode": "ro"
                }
            }
        )

        return SandboxContainer(container, runtime)
```
