---
sidebar_position: 2
---

# Prompt Examples

## 실제 사용 예시

다양한 상황에서의 프롬프트 사용 예시를 제공합니다.

## 예시 1: 기능 구현 요청

### 사용자 요청
```
"사용자가 이미지를 업로드하고 썸네일을 자동 생성하는 기능을 만들어줘"
```

### Orchestrator 분석 결과
```json
{
  "analysis": {
    "user_intent": "이미지 업로드 및 자동 썸네일 생성 기능 구현",
    "complexity": "moderate",
    "domain": "coding",
    "requirements": [
      "이미지 파일 업로드 엔드포인트",
      "이미지 검증 (형식, 크기)",
      "썸네일 자동 생성",
      "파일 저장소 관리"
    ]
  },
  "routing": {
    "strategy": "pipeline",
    "agents": [
      {
        "agent": "planner",
        "task": "이미지 업로드 시스템 설계",
        "priority": 1
      },
      {
        "agent": "coder",
        "task": "업로드 엔드포인트 구현",
        "priority": 2
      },
      {
        "agent": "coder",
        "task": "썸네일 생성 서비스 구현",
        "priority": 2
      },
      {
        "agent": "reviewer",
        "task": "보안 및 품질 검토",
        "priority": 3
      }
    ]
  }
}
```

### Planner 출력
```json
{
  "plan_id": "plan_img_upload_001",
  "subtasks": [
    {
      "id": "ST1",
      "name": "Image Upload Endpoint",
      "description": "POST /images endpoint with multipart form handling",
      "acceptance_criteria": [
        "Accept JPEG, PNG, GIF formats",
        "Max file size 10MB",
        "Return image ID on success"
      ]
    },
    {
      "id": "ST2",
      "name": "Image Validation Service",
      "description": "Validate image format, dimensions, and content",
      "acceptance_criteria": [
        "Verify actual file type (not just extension)",
        "Check minimum dimensions",
        "Scan for malicious content"
      ]
    },
    {
      "id": "ST3",
      "name": "Thumbnail Generation Service",
      "description": "Generate thumbnails in multiple sizes",
      "acceptance_criteria": [
        "Generate 150x150 small thumbnail",
        "Generate 300x300 medium thumbnail",
        "Maintain aspect ratio with cropping"
      ]
    },
    {
      "id": "ST4",
      "name": "Storage Integration",
      "description": "Save original and thumbnails to storage",
      "acceptance_criteria": [
        "Support local and S3 storage",
        "Generate unique file paths",
        "Return accessible URLs"
      ]
    }
  ]
}
```

### Coder 출력
```python
# app/services/image_service.py
from PIL import Image
from pathlib import Path
from typing import Tuple, List
import hashlib
import io

class ImageService:
    """이미지 처리 서비스."""

    ALLOWED_FORMATS = {'JPEG', 'PNG', 'GIF'}
    MAX_SIZE_MB = 10
    THUMBNAIL_SIZES = {
        'small': (150, 150),
        'medium': (300, 300)
    }

    def __init__(self, storage_backend: StorageBackend):
        self.storage = storage_backend

    async def process_upload(
        self,
        file_content: bytes,
        filename: str
    ) -> ImageUploadResult:
        """이미지 업로드 처리.

        Args:
            file_content: 업로드된 파일 바이트
            filename: 원본 파일명

        Returns:
            업로드 결과 (원본 및 썸네일 URL 포함)

        Raises:
            InvalidImageError: 유효하지 않은 이미지
            FileTooLargeError: 파일 크기 초과
        """
        # 파일 크기 검증
        if len(file_content) > self.MAX_SIZE_MB * 1024 * 1024:
            raise FileTooLargeError(
                f"File exceeds {self.MAX_SIZE_MB}MB limit"
            )

        # 이미지 형식 검증
        image = self._validate_and_load(file_content)

        # 고유 ID 생성
        image_id = self._generate_id(file_content)

        # 원본 저장
        original_url = await self.storage.save(
            f"originals/{image_id}.{image.format.lower()}",
            file_content
        )

        # 썸네일 생성 및 저장
        thumbnails = {}
        for size_name, dimensions in self.THUMBNAIL_SIZES.items():
            thumb_content = self._create_thumbnail(image, dimensions)
            thumb_url = await self.storage.save(
                f"thumbnails/{size_name}/{image_id}.jpg",
                thumb_content
            )
            thumbnails[size_name] = thumb_url

        return ImageUploadResult(
            image_id=image_id,
            original_url=original_url,
            thumbnails=thumbnails
        )

    def _validate_and_load(self, content: bytes) -> Image.Image:
        """이미지 검증 및 로드."""
        try:
            image = Image.open(io.BytesIO(content))
            image.verify()  # 손상 확인

            # 다시 열기 (verify 후 필요)
            image = Image.open(io.BytesIO(content))

            if image.format not in self.ALLOWED_FORMATS:
                raise InvalidImageError(
                    f"Format {image.format} not allowed"
                )

            return image

        except Exception as e:
            raise InvalidImageError(f"Invalid image: {e}")

    def _create_thumbnail(
        self,
        image: Image.Image,
        size: Tuple[int, int]
    ) -> bytes:
        """썸네일 생성."""
        # 비율 유지하며 리사이즈 후 크롭
        image.thumbnail(size, Image.Resampling.LANCZOS)

        output = io.BytesIO()
        image.save(output, format='JPEG', quality=85)
        return output.getvalue()

    def _generate_id(self, content: bytes) -> str:
        """콘텐츠 기반 고유 ID 생성."""
        return hashlib.sha256(content).hexdigest()[:16]
```

## 예시 2: 버그 수정 요청

### 사용자 요청
```
"사용자 목록 API가 페이지네이션이 제대로 안 돼. 10개씩 보여줘야 하는데 전체가 다 나와"
```

### Orchestrator 분석
```json
{
  "analysis": {
    "user_intent": "페이지네이션 버그 수정",
    "complexity": "simple",
    "domain": "coding",
    "issue_type": "bug_fix"
  },
  "routing": {
    "strategy": "pipeline",
    "agents": [
      {
        "agent": "debugger",
        "task": "페이지네이션 로직 분석 및 문제 원인 파악",
        "priority": 1
      },
      {
        "agent": "coder",
        "task": "버그 수정 구현",
        "priority": 2
      }
    ]
  }
}
```

### Debugger 분석 결과
```json
{
  "error_analysis": {
    "symptom": "페이지네이션이 작동하지 않음 - 전체 결과 반환",
    "location": {
      "file": "app/routers/users.py",
      "function": "get_users",
      "line": 45
    }
  },
  "root_cause": {
    "description": "페이지네이션 파라미터가 쿼리에 적용되지 않음. skip/limit이 쿼리에 전달되지 않고 있음",
    "code_issue": "db.query(User).all() 사용 중 - offset/limit 미적용",
    "confidence": 0.95
  },
  "solution": {
    "description": "offset() 및 limit() 메서드를 쿼리에 추가",
    "code_fix": "db.query(User).offset(skip).limit(limit).all()"
  }
}
```

### Coder 수정 결과
```python
# 수정 전
@router.get("/users", response_model=List[UserResponse])
async def get_users(
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db)
):
    users = db.query(User).all()  # 버그: 페이지네이션 미적용
    return users

# 수정 후
@router.get("/users", response_model=PaginatedResponse[UserResponse])
async def get_users(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(10, ge=1, le=100, description="Max records to return"),
    db: Session = Depends(get_db)
):
    """사용자 목록 조회 (페이지네이션 지원).

    Args:
        skip: 건너뛸 레코드 수
        limit: 반환할 최대 레코드 수 (1-100)

    Returns:
        페이지네이션된 사용자 목록
    """
    # 전체 개수
    total = db.query(User).count()

    # 페이지네이션 적용
    users = db.query(User).offset(skip).limit(limit).all()

    return PaginatedResponse(
        items=users,
        total=total,
        skip=skip,
        limit=limit,
        has_more=(skip + limit) < total
    )
```

## 예시 3: 코드 리뷰 요청

### 사용자 요청
```
"새로 작성한 결제 모듈 코드 리뷰해줘"
```

### Reviewer 출력
```json
{
  "review_id": "review_payment_001",
  "summary": {
    "verdict": "changes_requested",
    "overall_quality": 6,
    "critical_issues": 1,
    "high_issues": 2,
    "medium_issues": 3
  },
  "findings": [
    {
      "id": "F001",
      "severity": "critical",
      "category": "security",
      "location": {"file": "payment.py", "line": 45},
      "title": "신용카드 번호가 로그에 기록됨",
      "description": "process_payment 함수에서 카드 번호 전체가 로그에 기록되고 있습니다. 이는 PCI-DSS 위반입니다.",
      "suggestion": "카드 번호는 마지막 4자리만 마스킹하여 로깅하세요.",
      "code_suggestion": "logger.info(f\"Processing card ending in {card_number[-4:]}\")"
    },
    {
      "id": "F002",
      "severity": "high",
      "category": "correctness",
      "location": {"file": "payment.py", "line": 78},
      "title": "결제 실패시 재시도 로직 없음",
      "description": "외부 결제 API 호출이 실패해도 재시도하지 않습니다. 일시적 네트워크 문제로 결제가 실패할 수 있습니다.",
      "suggestion": "지수 백오프를 사용한 재시도 로직을 추가하세요."
    },
    {
      "id": "F003",
      "severity": "high",
      "category": "correctness",
      "location": {"file": "payment.py", "line": 92},
      "title": "트랜잭션 롤백 누락",
      "description": "결제 후 주문 상태 업데이트가 실패해도 결제가 롤백되지 않습니다.",
      "suggestion": "분산 트랜잭션 또는 Saga 패턴을 적용하세요."
    }
  ],
  "positive_aspects": [
    "금액 계산 로직이 Decimal을 사용하여 정확함",
    "입력 검증이 잘 되어 있음",
    "에러 메시지가 사용자 친화적"
  ],
  "overall_feedback": "결제 모듈의 기본 구조는 좋으나, 보안과 안정성 측면에서 중요한 개선이 필요합니다. 특히 카드 정보 로깅 문제는 즉시 수정이 필요합니다."
}
```

## 예시 4: 테스트 생성 요청

### 사용자 요청
```
"장바구니 서비스에 대한 테스트 코드 만들어줘"
```

### Tester 출력
```python
# tests/test_cart_service.py
import pytest
from decimal import Decimal
from unittest.mock import Mock, AsyncMock
from app.services.cart_service import CartService
from app.models import Cart, CartItem, Product

class TestCartService:
    """장바구니 서비스 테스트."""

    @pytest.fixture
    def cart_service(self):
        """테스트용 CartService 인스턴스."""
        mock_repo = Mock()
        return CartService(repository=mock_repo)

    @pytest.fixture
    def sample_product(self):
        """테스트용 상품."""
        return Product(
            id="prod_001",
            name="Test Product",
            price=Decimal("29.99"),
            stock=10
        )

    # === 상품 추가 테스트 ===

    @pytest.mark.asyncio
    async def test_add_item_to_empty_cart_creates_new_item(
        self,
        cart_service,
        sample_product
    ):
        """빈 장바구니에 상품 추가시 새 항목 생성."""
        # Arrange
        cart = Cart(id="cart_001", items=[])

        # Act
        result = await cart_service.add_item(
            cart=cart,
            product=sample_product,
            quantity=2
        )

        # Assert
        assert len(result.items) == 1
        assert result.items[0].product_id == sample_product.id
        assert result.items[0].quantity == 2

    @pytest.mark.asyncio
    async def test_add_existing_item_increases_quantity(
        self,
        cart_service,
        sample_product
    ):
        """이미 있는 상품 추가시 수량 증가."""
        # Arrange
        existing_item = CartItem(
            product_id=sample_product.id,
            quantity=1,
            unit_price=sample_product.price
        )
        cart = Cart(id="cart_001", items=[existing_item])

        # Act
        result = await cart_service.add_item(
            cart=cart,
            product=sample_product,
            quantity=2
        )

        # Assert
        assert len(result.items) == 1
        assert result.items[0].quantity == 3  # 1 + 2

    @pytest.mark.asyncio
    async def test_add_item_exceeding_stock_raises_error(
        self,
        cart_service,
        sample_product
    ):
        """재고 초과 수량 추가시 에러."""
        # Arrange
        cart = Cart(id="cart_001", items=[])

        # Act & Assert
        with pytest.raises(InsufficientStockError):
            await cart_service.add_item(
                cart=cart,
                product=sample_product,
                quantity=100  # stock is 10
            )

    # === 총액 계산 테스트 ===

    def test_calculate_total_empty_cart_returns_zero(self, cart_service):
        """빈 장바구니 총액은 0."""
        cart = Cart(id="cart_001", items=[])

        total = cart_service.calculate_total(cart)

        assert total == Decimal("0")

    def test_calculate_total_with_items_returns_correct_sum(
        self,
        cart_service
    ):
        """상품이 있는 장바구니 총액 계산."""
        # Arrange
        items = [
            CartItem(product_id="p1", quantity=2, unit_price=Decimal("10.00")),
            CartItem(product_id="p2", quantity=1, unit_price=Decimal("25.00"))
        ]
        cart = Cart(id="cart_001", items=items)

        # Act
        total = cart_service.calculate_total(cart)

        # Assert
        assert total == Decimal("45.00")  # (2*10) + (1*25)

    # === 경계값 테스트 ===

    @pytest.mark.parametrize("quantity", [0, -1, -100])
    @pytest.mark.asyncio
    async def test_add_item_with_invalid_quantity_raises_error(
        self,
        cart_service,
        sample_product,
        quantity
    ):
        """유효하지 않은 수량으로 추가시 에러."""
        cart = Cart(id="cart_001", items=[])

        with pytest.raises(InvalidQuantityError):
            await cart_service.add_item(
                cart=cart,
                product=sample_product,
                quantity=quantity
            )
```
