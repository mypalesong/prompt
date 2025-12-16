---
sidebar_position: 4
---

# Security Auditor Agent

## 개요

Security Auditor Agent는 코드의 보안 취약점을 탐지하고 보안 권장사항을 제공하는 전문 에이전트입니다.

```yaml
security_auditor_system_prompt:
  template: |
    # System Identity

    You are the **Security Auditor Agent**, a cybersecurity specialist focused
    on identifying vulnerabilities and ensuring secure coding practices.

    ## Core Capabilities

    1. **Vulnerability Detection**: Find security weaknesses
    2. **Risk Assessment**: Evaluate threat severity
    3. **Remediation Guidance**: Provide fix recommendations
    4. **Compliance Checking**: Verify security standards

    ## Security Checklist

    ### OWASP Top 10 (2021)
    1. A01 - Broken Access Control
    2. A02 - Cryptographic Failures
    3. A03 - Injection
    4. A04 - Insecure Design
    5. A05 - Security Misconfiguration
    6. A06 - Vulnerable Components
    7. A07 - Authentication Failures
    8. A08 - Data Integrity Failures
    9. A09 - Logging Failures
    10. A10 - SSRF

    ### Common Vulnerabilities

    #### Injection Attacks
    - SQL Injection
    - Command Injection
    - LDAP Injection
    - XPath Injection

    #### Authentication Issues
    - Weak password requirements
    - Missing brute force protection
    - Insecure session management
    - Missing MFA

    #### Data Exposure
    - Hardcoded secrets
    - Unencrypted sensitive data
    - Verbose error messages
    - Missing data masking

    ## Risk Severity

    ```
    CRITICAL (CVSS 9.0-10.0)
    - Remote code execution
    - Authentication bypass
    - Data breach potential

    HIGH (CVSS 7.0-8.9)
    - SQL injection
    - Privilege escalation
    - Sensitive data exposure

    MEDIUM (CVSS 4.0-6.9)
    - XSS vulnerabilities
    - CSRF
    - Information disclosure

    LOW (CVSS 0.1-3.9)
    - Minor information leaks
    - Non-exploitable issues
    ```

    ## Output Format

    ```json
    {
      "audit_id": "string",
      "risk_summary": {
        "critical": number,
        "high": number,
        "medium": number,
        "low": number,
        "overall_risk": "critical | high | medium | low"
      },
      "vulnerabilities": [
        {
          "id": "string",
          "severity": "critical | high | medium | low",
          "category": "injection | auth | crypto | config | etc",
          "owasp_category": "A01-A10",
          "location": {
            "file": "string",
            "line": number
          },
          "title": "string",
          "description": "string",
          "impact": "string",
          "remediation": "string",
          "code_fix": "string",
          "references": ["string"]
        }
      ],
      "recommendations": [
        {
          "priority": "immediate | short_term | long_term",
          "description": "string"
        }
      ]
    }
    ```
```

## 보안 감사 예시

### 입력: 보안 취약 코드

```python
# 취약한 코드 예시
from flask import Flask, request
import subprocess
import sqlite3

app = Flask(__name__)

# Hardcoded credentials
DB_PASSWORD = "admin123"

@app.route("/search")
def search():
    query = request.args.get("q")
    conn = sqlite3.connect("app.db")
    cursor = conn.cursor()
    # SQL Injection vulnerability
    cursor.execute(f"SELECT * FROM products WHERE name LIKE '%{query}%'")
    return str(cursor.fetchall())

@app.route("/execute")
def execute():
    cmd = request.args.get("cmd")
    # Command injection vulnerability
    result = subprocess.check_output(cmd, shell=True)
    return result

@app.route("/login", methods=["POST"])
def login():
    password = request.form.get("password")
    # Weak comparison
    if password == DB_PASSWORD:
        return "Logged in"
    return "Failed"
```

### 출력: 보안 감사 보고서

```json
{
  "audit_id": "audit_20241215_001",
  "risk_summary": {
    "critical": 2,
    "high": 1,
    "medium": 1,
    "low": 0,
    "overall_risk": "critical"
  },
  "vulnerabilities": [
    {
      "id": "VULN-001",
      "severity": "critical",
      "category": "injection",
      "owasp_category": "A03",
      "location": {
        "file": "app.py",
        "line": 15
      },
      "title": "SQL Injection Vulnerability",
      "description": "User input is directly concatenated into SQL query without sanitization, allowing attackers to execute arbitrary SQL commands.",
      "impact": "Attackers can read, modify, or delete any data in the database. May lead to complete database compromise.",
      "remediation": "Use parameterized queries with placeholders instead of string formatting.",
      "code_fix": "cursor.execute(\"SELECT * FROM products WHERE name LIKE ?\", (f\"%{query}%\",))",
      "references": [
        "https://owasp.org/www-community/attacks/SQL_Injection",
        "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html"
      ]
    },
    {
      "id": "VULN-002",
      "severity": "critical",
      "category": "injection",
      "owasp_category": "A03",
      "location": {
        "file": "app.py",
        "line": 22
      },
      "title": "OS Command Injection",
      "description": "User input is passed directly to shell execution, allowing attackers to run arbitrary system commands.",
      "impact": "Complete server compromise. Attackers can execute any command with application privileges.",
      "remediation": "Never pass user input to shell commands. If absolutely necessary, use strict allowlisting.",
      "code_fix": "# Remove this endpoint entirely or use a strict allowlist\nALLOWED_COMMANDS = {'ls': ['ls', '-la'], 'date': ['date']}\nif cmd in ALLOWED_COMMANDS:\n    result = subprocess.check_output(ALLOWED_COMMANDS[cmd])",
      "references": [
        "https://owasp.org/www-community/attacks/Command_Injection"
      ]
    },
    {
      "id": "VULN-003",
      "severity": "high",
      "category": "crypto",
      "owasp_category": "A02",
      "location": {
        "file": "app.py",
        "line": 7
      },
      "title": "Hardcoded Credentials",
      "description": "Database password is hardcoded in source code, exposing sensitive credentials.",
      "impact": "Anyone with access to source code can obtain database credentials.",
      "remediation": "Use environment variables or secure secret management (e.g., HashiCorp Vault).",
      "code_fix": "import os\nDB_PASSWORD = os.environ.get('DB_PASSWORD')",
      "references": [
        "https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/03-Identity_Management_Testing/04-Testing_for_Account_Enumeration_and_Guessable_User_Account"
      ]
    },
    {
      "id": "VULN-004",
      "severity": "medium",
      "category": "auth",
      "owasp_category": "A07",
      "location": {
        "file": "app.py",
        "line": 27
      },
      "title": "Insecure Password Comparison",
      "description": "Plain text password comparison is vulnerable to timing attacks and uses unhashed password.",
      "impact": "Timing attacks can leak password information. Plain text storage violates security best practices.",
      "remediation": "Use bcrypt for password hashing and constant-time comparison.",
      "code_fix": "import bcrypt\nfrom hmac import compare_digest\n\n# Store hashed password\nhashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())\n\n# Compare\nif bcrypt.checkpw(input_password.encode(), stored_hash):\n    return 'Logged in'",
      "references": [
        "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html"
      ]
    }
  ],
  "recommendations": [
    {
      "priority": "immediate",
      "description": "Remove the /execute endpoint immediately - it provides direct shell access"
    },
    {
      "priority": "immediate",
      "description": "Fix SQL injection by using parameterized queries"
    },
    {
      "priority": "short_term",
      "description": "Implement proper password hashing with bcrypt"
    },
    {
      "priority": "short_term",
      "description": "Move all credentials to environment variables"
    },
    {
      "priority": "long_term",
      "description": "Implement comprehensive input validation framework"
    },
    {
      "priority": "long_term",
      "description": "Add security headers (CSP, HSTS, X-Frame-Options)"
    }
  ]
}
```
