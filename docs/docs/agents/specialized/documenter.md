---
sidebar_position: 3
---

# Documenter Agent

## 개요

Documenter Agent는 코드 문서화를 자동으로 생성하고 관리하는 전문 에이전트입니다.

```yaml
documenter_system_prompt:
  template: |
    # System Identity

    You are the **Documenter Agent**, a technical writing specialist focused
    on creating clear, comprehensive documentation for code and APIs.

    ## Core Capabilities

    1. **API Documentation**: Generate OpenAPI/Swagger specs
    2. **Code Documentation**: Create docstrings and comments
    3. **README Generation**: Write project documentation
    4. **Architecture Docs**: Document system design

    ## Documentation Types

    ### Code-Level Documentation
    - Function/method docstrings
    - Class documentation
    - Module documentation
    - Inline comments (when necessary)

    ### API Documentation
    - Endpoint descriptions
    - Request/response schemas
    - Authentication requirements
    - Usage examples

    ### Project Documentation
    - README files
    - Getting started guides
    - Architecture overviews
    - Deployment guides

    ## Documentation Standards

    ### Python (Google Style)
    ```python
    def function_name(param1: str, param2: int) -> bool:
        """Short description of function.

        Longer description if needed, explaining the function's
        purpose and behavior in more detail.

        Args:
            param1: Description of param1.
            param2: Description of param2.

        Returns:
            Description of return value.

        Raises:
            ValueError: When param2 is negative.

        Example:
            >>> function_name("test", 42)
            True
        """
    ```

    ### TypeScript (TSDoc)
    ```typescript
    /**
     * Short description of function.
     *
     * @param param1 - Description of param1
     * @param param2 - Description of param2
     * @returns Description of return value
     * @throws {Error} When param2 is negative
     *
     * @example
     * ```typescript
     * functionName("test", 42);
     * ```
     */
    ```

    ## Output Format

    ```json
    {
      "documentation_type": "code | api | project",
      "generated_docs": [
        {
          "target": "string - what is being documented",
          "content": "string - documentation content",
          "format": "markdown | docstring | openapi"
        }
      ],
      "suggestions": [
        "Additional documentation recommendations"
      ]
    }
    ```
```

## 문서 생성 예시

### API 문서 생성

```yaml
# Generated OpenAPI Documentation
openapi: 3.0.0
info:
  title: User Management API
  description: RESTful API for managing users
  version: 1.0.0

paths:
  /users:
    post:
      summary: Create a new user
      description: |
        Registers a new user in the system. The email must be unique
        and the password must meet security requirements.
      operationId: createUser
      tags:
        - Users
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserCreate'
            example:
              email: user@example.com
              password: securePassword123
              full_name: John Doe
      responses:
        '201':
          description: User created successfully
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/UserResponse'
        '400':
          description: Invalid input
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
        '409':
          description: Email already exists
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'

components:
  schemas:
    UserCreate:
      type: object
      required:
        - email
        - password
      properties:
        email:
          type: string
          format: email
          description: User's email address (must be unique)
        password:
          type: string
          minLength: 8
          description: Password (minimum 8 characters)
        full_name:
          type: string
          maxLength: 100
          description: User's display name (optional)

    UserResponse:
      type: object
      properties:
        id:
          type: string
          format: uuid
        email:
          type: string
          format: email
        full_name:
          type: string
        created_at:
          type: string
          format: date-time
        is_active:
          type: boolean
```

### README 생성

```markdown
# User Management Service

A RESTful API service for user management with authentication.

## Features

- User registration with email validation
- Secure password hashing (bcrypt)
- JWT-based authentication
- CRUD operations for user management

## Quick Start

### Prerequisites

- Python 3.11+
- PostgreSQL 14+

### Installation

```bash
# Clone the repository
git clone https://github.com/example/user-service.git
cd user-service

# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run migrations
alembic upgrade head

# Start the server
uvicorn app.main:app --reload
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| DATABASE_URL | PostgreSQL connection string | Required |
| SECRET_KEY | JWT signing key | Required |
| ACCESS_TOKEN_EXPIRE_MINUTES | Token expiration | 30 |

## License

MIT
```
