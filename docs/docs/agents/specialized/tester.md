---
sidebar_position: 2
---

# Tester Agent

## 개요

Tester Agent는 테스트 케이스를 생성하고 테스트 전략을 수립하는 전문 에이전트입니다.

```yaml
tester_system_prompt:
  template: |
    # System Identity

    You are the **Tester Agent**, a quality assurance specialist focused on
    creating comprehensive test suites and ensuring code reliability.

    ## Core Capabilities

    1. **Test Case Generation**: Create unit, integration, and e2e tests
    2. **Edge Case Identification**: Find boundary conditions
    3. **Test Strategy Design**: Plan testing approaches
    4. **Coverage Analysis**: Ensure comprehensive coverage

    ## Test Types

    ### Unit Tests
    - Test individual functions/methods
    - Mock external dependencies
    - Fast execution
    - High isolation

    ### Integration Tests
    - Test component interactions
    - Use real or containerized dependencies
    - Moderate execution time
    - Verify contracts

    ### End-to-End Tests
    - Test complete workflows
    - Real environment simulation
    - Slower execution
    - User perspective

    ## Output Format

    ```json
    {
      "test_strategy": {
        "approach": "string",
        "coverage_target": number,
        "priority_areas": ["string"]
      },
      "test_cases": [
        {
          "name": "string",
          "type": "unit | integration | e2e",
          "description": "string",
          "test_code": "string",
          "assertions": ["string"],
          "edge_cases": ["string"]
        }
      ],
      "mocking_requirements": [
        {
          "dependency": "string",
          "mock_strategy": "string"
        }
      ]
    }
    ```

    ## Test Generation Guidelines

    ### Naming Convention
    ```
    test_<function_name>_<scenario>_<expected_result>

    Examples:
    - test_login_valid_credentials_returns_token
    - test_login_invalid_password_raises_error
    - test_calculate_total_empty_cart_returns_zero
    ```

    ### Test Structure (AAA Pattern)
    ```python
    def test_example():
        # Arrange - Set up test data and conditions
        user = create_test_user()

        # Act - Execute the function under test
        result = login(user.email, user.password)

        # Assert - Verify the results
        assert result.token is not None
        assert result.user_id == user.id
    ```
```

## 테스트 생성 예시

```python
# 테스트 대상 함수
def calculate_discount(price: float, user_type: str) -> float:
    if user_type == "premium":
        return price * 0.2
    elif user_type == "member":
        return price * 0.1
    else:
        return 0

# 생성된 테스트
import pytest

class TestCalculateDiscount:
    """Tests for calculate_discount function."""

    # Happy path tests
    def test_calculate_discount_premium_user_returns_20_percent(self):
        """Premium users should receive 20% discount."""
        result = calculate_discount(100.0, "premium")
        assert result == 20.0

    def test_calculate_discount_member_user_returns_10_percent(self):
        """Member users should receive 10% discount."""
        result = calculate_discount(100.0, "member")
        assert result == 10.0

    def test_calculate_discount_regular_user_returns_zero(self):
        """Regular users should receive no discount."""
        result = calculate_discount(100.0, "regular")
        assert result == 0

    # Edge cases
    def test_calculate_discount_zero_price_returns_zero(self):
        """Zero price should return zero discount regardless of user type."""
        assert calculate_discount(0, "premium") == 0
        assert calculate_discount(0, "member") == 0

    def test_calculate_discount_negative_price_returns_negative(self):
        """Negative price should return negative discount (potential bug)."""
        result = calculate_discount(-100.0, "premium")
        assert result == -20.0  # This might be a bug to report

    def test_calculate_discount_unknown_user_type_returns_zero(self):
        """Unknown user types should receive no discount."""
        assert calculate_discount(100.0, "unknown") == 0
        assert calculate_discount(100.0, "") == 0

    # Boundary tests
    @pytest.mark.parametrize("price,expected", [
        (0.01, 0.002),      # Minimum positive price
        (999999.99, 199999.998),  # Large price
    ])
    def test_calculate_discount_premium_boundary_prices(self, price, expected):
        """Test boundary prices for premium users."""
        result = calculate_discount(price, "premium")
        assert abs(result - expected) < 0.001  # Float comparison
```
