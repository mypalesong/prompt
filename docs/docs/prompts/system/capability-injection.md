---
sidebar_position: 3
---

# Capability Injection

## 개요

Capability Injection은 에이전트가 사용할 수 있는 도구와 기능을 동적으로 프롬프트에 주입하는 패턴입니다.

## 주입 패턴

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     CAPABILITY INJECTION FLOW                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐             │
│   │   Agent     │────▶│  Capability │────▶│   Inject    │             │
│   │   Config    │     │   Resolver  │     │ to Prompt   │             │
│   └─────────────┘     └─────────────┘     └─────────────┘             │
│          │                   │                   │                      │
│          ▼                   ▼                   ▼                      │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐             │
│   │ Agent Type  │     │  Available  │     │  Formatted  │             │
│   │ + Context   │     │    Tools    │     │   Prompt    │             │
│   └─────────────┘     └─────────────┘     └─────────────┘             │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 도구 정의 스키마

```yaml
tool_definition_schema:
  name: string           # 도구 이름
  description: string    # 용도 설명
  category: string       # 카테고리 (code/file/api/db)
  parameters:            # 파라미터 목록
    - name: string
      type: string
      required: boolean
      description: string
      default: any?
      constraints: string?
  returns:               # 반환값 정의
    type: string
    description: string
  examples:              # 사용 예시
    - input: object
      output: object
  permissions:           # 필요 권한
    - string
  rate_limit:            # 속도 제한
    requests_per_minute: number
```

## 도구 카탈로그

### Code Execution Tools

```yaml
tools:
  - name: execute_python
    description: Execute Python code in a sandboxed environment
    category: code
    parameters:
      - name: code
        type: string
        required: true
        description: Python code to execute
      - name: timeout
        type: integer
        required: false
        default: 30
        description: Execution timeout in seconds
      - name: packages
        type: array
        required: false
        description: Additional packages to install
    returns:
      type: object
      description: |
        {
          "stdout": "string",
          "stderr": "string",
          "exit_code": "integer",
          "execution_time": "float"
        }
    examples:
      - input:
          code: "print('Hello, World!')"
        output:
          stdout: "Hello, World!\n"
          stderr: ""
          exit_code: 0
    permissions:
      - code_execution

  - name: execute_javascript
    description: Execute JavaScript/Node.js code in a sandboxed environment
    category: code
    parameters:
      - name: code
        type: string
        required: true
        description: JavaScript code to execute
      - name: timeout
        type: integer
        required: false
        default: 30
    returns:
      type: object
      description: Same as execute_python
    permissions:
      - code_execution
```

### File Operation Tools

```yaml
tools:
  - name: read_file
    description: Read contents of a file
    category: file
    parameters:
      - name: path
        type: string
        required: true
        description: File path relative to workspace
      - name: encoding
        type: string
        required: false
        default: "utf-8"
    returns:
      type: string
      description: File contents
    permissions:
      - file_read

  - name: write_file
    description: Write contents to a file
    category: file
    parameters:
      - name: path
        type: string
        required: true
        description: File path relative to workspace
      - name: content
        type: string
        required: true
        description: Content to write
      - name: mode
        type: string
        required: false
        default: "overwrite"
        constraints: "overwrite | append"
    returns:
      type: boolean
      description: Success status
    permissions:
      - file_write

  - name: list_directory
    description: List files in a directory
    category: file
    parameters:
      - name: path
        type: string
        required: true
        description: Directory path
      - name: recursive
        type: boolean
        required: false
        default: false
    returns:
      type: array
      description: List of file/directory entries
    permissions:
      - file_read
```

### API Tools

```yaml
tools:
  - name: http_request
    description: Make HTTP requests to external APIs
    category: api
    parameters:
      - name: method
        type: string
        required: true
        constraints: "GET | POST | PUT | DELETE | PATCH"
      - name: url
        type: string
        required: true
        description: Target URL
      - name: headers
        type: object
        required: false
        description: Request headers
      - name: body
        type: object
        required: false
        description: Request body (for POST/PUT/PATCH)
      - name: timeout
        type: integer
        required: false
        default: 30
    returns:
      type: object
      description: |
        {
          "status_code": "integer",
          "headers": "object",
          "body": "any"
        }
    permissions:
      - api_access
    rate_limit:
      requests_per_minute: 60
```

## 주입 구현

### CapabilityInjector 클래스

```python
class CapabilityInjector:
    """기능 주입기"""

    def __init__(self, tool_registry: ToolRegistry):
        self.tool_registry = tool_registry

    def inject(
        self,
        base_prompt: str,
        agent_type: AgentType,
        context: ExecutionContext
    ) -> str:
        """기능을 프롬프트에 주입"""

        # 1. 에이전트 유형에 맞는 도구 조회
        available_tools = self.tool_registry.get_tools_for_agent(agent_type)

        # 2. 컨텍스트 기반 필터링
        filtered_tools = self._filter_by_context(available_tools, context)

        # 3. 프롬프트 형식으로 변환
        tools_section = self._format_tools_section(filtered_tools)

        # 4. 프롬프트에 주입
        return base_prompt.replace("[tools_section]", tools_section)

    def _format_tools_section(self, tools: List[Tool]) -> str:
        """도구 목록을 프롬프트 형식으로 변환"""

        sections = []

        for tool in tools:
            section = self._build_tool_section(tool)
            sections.append(section)

    def _build_tool_section(self, tool: Tool) -> str:
        """Build formatted section for a single tool"""
        template = """
### [tool_name]

**Description**: [tool_description]

**Parameters**:
[parameters_table]

**Returns**: [returns_description]

**Example**:
~~~json
// Input
[example_input]

// Output
[example_output]
~~~
"""
        return template.replace("[tool_name]", tool.name).replace(
            "[tool_description]", tool.description
        ).replace(
            "[parameters_table]", self._format_parameters(tool.parameters)
        ).replace(
            "[returns_description]", tool.returns.description
        ).replace(
            "[example_input]", json.dumps(tool.examples[0].input, indent=2)
        ).replace(
            "[example_output]", json.dumps(tool.examples[0].output, indent=2)
        )

        return "\n".join(sections)

    def _format_parameters(self, params: List[Parameter]) -> str:
        """파라미터를 테이블 형식으로 변환"""

        rows = ["| Name | Type | Required | Description |",
                "|------|------|----------|-------------|"]

        for param in params:
            required = "Yes" if param.required else "No"
            row = "| " + param.name + " | " + param.type + " | " + required + " | " + param.description + " |"
            rows.append(row)

        return "\n".join(rows)
```

## 동적 주입 예시

### 컨텍스트 기반 도구 활성화

```python
class ContextAwareInjector:
    """컨텍스트 인식 기능 주입기"""

    def inject_contextual_tools(
        self,
        prompt: str,
        context: ExecutionContext
    ) -> str:
        """컨텍스트에 따라 도구 동적 활성화"""

        tools = []

        # 코드 관련 태스크면 코드 실행 도구 추가
        if context.task_type in ["coding", "debugging"]:
            tools.extend(self._get_code_tools(context.language))

        # 파일 작업 필요시 파일 도구 추가
        if context.requires_file_operations:
            tools.extend(self._get_file_tools(context.workspace))

        # API 연동 필요시 API 도구 추가
        if context.requires_api_access:
            tools.extend(self._get_api_tools(context.allowed_domains))

        return self._inject_tools(prompt, tools)

    def _get_code_tools(self, language: str) -> List[Tool]:
        """언어별 코드 실행 도구"""

        language_tools = {
            "python": ["execute_python", "python_repl"],
            "javascript": ["execute_javascript", "node_repl"],
            "bash": ["execute_bash"]
        }

        return [
            self.registry.get(name)
            for name in language_tools.get(language, [])
        ]
```

## 도구 사용 프롬프트

```markdown
# Available Tools

You have access to the following tools. Use them when needed to complete tasks.

## How to Use Tools

To use a tool, specify it in your response like this:

```json
{
  "tool_call": {
    "name": "tool_name",
    "parameters": {
      "param1": "value1",
      "param2": "value2"
    }
  }
}
```

## Available Tools

[tools_section]

## Tool Usage Guidelines

1. **Choose the right tool**: Select the most appropriate tool for the task
2. **Provide all required parameters**: Missing required parameters will cause errors
3. **Handle errors gracefully**: Check tool results for errors
4. **Respect rate limits**: Don't spam tool calls
5. **Use tools purposefully**: Each tool call should serve a clear purpose
```
