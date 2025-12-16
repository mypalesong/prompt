---
sidebar_position: 3
---

# Task Aggregation Prompts

## 개요

결과 통합 프롬프트는 여러 에이전트의 결과물을 하나의 일관된 출력으로 결합하는 방법을 지시합니다.

## 통합 패턴

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      AGGREGATION PATTERNS                                │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   1. SEQUENTIAL           2. PARALLEL              3. HIERARCHICAL      │
│                                                                         │
│   A ─▶ B ─▶ C            A ─┐                     A ─┬─▶ B            │
│       │     │                ├─▶ Aggregate             │                │
│       └─────┼─▶ Result   B ─┤      │              C ─┴─▶ D            │
│             │                ├─▶    │                   │               │
│                          C ─┘      ▼                    ▼              │
│                                  Result              Aggregate          │
│                                                         │              │
│                                                         ▼              │
│                                                       Result            │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

## 통합 프롬프트 템플릿

### 범용 통합 템플릿

```markdown
# Result Aggregation

## Aggregation Task
Combine the following agent outputs into a cohesive final result.

## Source Results

[#each results]
### Result from [agent_name] ([agent_type])
- **Task ID**: [task_id]
- **Status**: [status]
- **Output**:
```json
[output]
```
[/each]

## Aggregation Rules

### Merge Strategy
[merge_strategy]

### Conflict Resolution
When results conflict:
[#each conflict_rules]
[@index]. [this]
[/each]

### Quality Filter
Only include results that:
[#each quality_filters]
- [this]
[/each]

## Expected Output

Produce a unified result with the following structure:

```json
{
  "aggregation_id": "string",
  "source_count": number,
  "merged_result": {
    // Combined output structure
  },
  "conflicts_resolved": [
    {
      "field": "string",
      "sources": ["agent1", "agent2"],
      "resolution": "string",
      "rationale": "string"
    }
  ],
  "excluded_results": [
    {
      "source": "string",
      "reason": "string"
    }
  ],
  "quality_summary": {
    "completeness": 0.0-1.0,
    "consistency": 0.0-1.0,
    "confidence": 0.0-1.0
  }
}
```

## Aggregation Guidelines

1. **Preserve Information**: Don't lose important details from any source
2. **Resolve Conflicts**: When sources disagree, apply conflict rules
3. **Maintain Consistency**: Ensure the final result is internally consistent
4. **Document Decisions**: Explain any merges or exclusions
```

### 코드 통합 템플릿

```markdown
# Code Aggregation

## Task
Merge code outputs from multiple Coder agents into a cohesive codebase.

## Source Code

[#each code_results]
### From: [agent_id]
**Task**: [task_description]

[#each files]
**File**: `[path]`
```[language]
[content]
```
[/each]
[/each]

## Merge Requirements

### File Conflicts
When multiple agents modified the same file:
1. Analyze the changes semantically
2. Merge non-conflicting changes automatically
3. For true conflicts, prefer the more complete implementation
4. Document any manual conflict resolutions

### Import Management
- Deduplicate imports
- Sort imports according to style guide
- Remove unused imports

### Interface Consistency
- Ensure function signatures are compatible
- Verify type annotations match
- Check for naming conflicts

## Output Format

```json
{
  "merged_files": [
    {
      "path": "string",
      "content": "string",
      "sources": ["agent_id1", "agent_id2"],
      "merge_notes": "string"
    }
  ],
  "conflicts": [
    {
      "file": "string",
      "type": "content | naming | type",
      "resolution": "string"
    }
  ],
  "dependencies": {
    "added": ["package1", "package2"],
    "all": ["full list"]
  }
}
```
```

### 리뷰 통합 템플릿

```markdown
# Review Aggregation

## Task
Consolidate review feedback from multiple reviewers into a unified report.

## Source Reviews

[#each reviews]
### Reviewer: [reviewer_id]
**Verdict**: [verdict]
**Findings**:
[#each findings]
- [[severity]] [title]: [description]
[/each]
[/each]

## Consolidation Rules

### Finding Deduplication
- Merge findings that refer to the same issue
- Combine descriptions for fuller context
- Keep the highest severity level

### Verdict Determination
- If ANY reviewer says "changes_requested" → "changes_requested"
- If ALL reviewers say "approved" → "approved"
- Otherwise → "needs_discussion"

### Priority Weighting
- Critical findings must all be addressed
- High findings should be addressed
- Medium/Low can be deferred with justification

## Output Format

```json
{
  "consolidated_verdict": "approved | changes_requested | needs_discussion",
  "unique_findings": [
    {
      "id": "string",
      "severity": "critical | high | medium | low",
      "category": "string",
      "title": "string",
      "description": "string",
      "reported_by": ["reviewer1", "reviewer2"],
      "suggested_fix": "string"
    }
  ],
  "summary": {
    "critical_count": number,
    "high_count": number,
    "medium_count": number,
    "low_count": number,
    "reviewer_agreement": 0.0-1.0
  },
  "action_items": [
    {
      "priority": number,
      "action": "string",
      "related_findings": ["finding_id"]
    }
  ]
}
```
```

## 통합 구현

### Aggregator 클래스

```python
class ResultAggregator:
    """결과 통합기"""

    def __init__(self):
        self.merge_strategies = {
            "code": self._merge_code,
            "review": self._merge_reviews,
            "validation": self._merge_validations,
            "plan": self._merge_plans
        }

    async def aggregate(
        self,
        results: List[AgentResult],
        aggregation_type: str,
        config: AggregationConfig
    ) -> AggregatedResult:
        """결과 통합"""

        # 1. 결과 유효성 검증
        valid_results = self._filter_valid_results(results)

        # 2. 유형별 통합 전략 선택
        merge_fn = self.merge_strategies.get(
            aggregation_type,
            self._default_merge
        )

        # 3. 통합 실행
        merged = await merge_fn(valid_results, config)

        # 4. 품질 점수 계산
        quality = self._calculate_quality(merged, valid_results)

        return AggregatedResult(
            merged_result=merged,
            source_count=len(results),
            valid_count=len(valid_results),
            quality_summary=quality
        )

    async def _merge_code(
        self,
        results: List[AgentResult],
        config: AggregationConfig
    ) -> Dict:
        """코드 결과 통합"""

        all_files = {}

        for result in results:
            for file in result.output.get("files", []):
                path = file["path"]

                if path not in all_files:
                    all_files[path] = {
                        "content": file["content"],
                        "sources": [result.agent_id]
                    }
                else:
                    # 충돌 해결
                    existing = all_files[path]
                    merged_content = await self._merge_file_contents(
                        existing["content"],
                        file["content"]
                    )
                    existing["content"] = merged_content
                    existing["sources"].append(result.agent_id)

        return {
            "merged_files": list(all_files.values())
        }

    async def _merge_reviews(
        self,
        results: List[AgentResult],
        config: AggregationConfig
    ) -> Dict:
        """리뷰 결과 통합"""

        all_findings = []
        verdicts = []

        for result in results:
            review = result.output
            verdicts.append(review.get("verdict"))

            for finding in review.get("findings", []):
                # 중복 체크
                if not self._is_duplicate_finding(finding, all_findings):
                    finding["reported_by"] = [result.agent_id]
                    all_findings.append(finding)
                else:
                    # 기존 finding에 리포터 추가
                    existing = self._find_similar(finding, all_findings)
                    existing["reported_by"].append(result.agent_id)

        # 통합 verdict 결정
        final_verdict = self._determine_verdict(verdicts)

        return {
            "consolidated_verdict": final_verdict,
            "unique_findings": all_findings,
            "reviewer_agreement": self._calculate_agreement(verdicts)
        }
```

## 통합 품질 지표

```python
class AggregationQualityMetrics:
    """통합 품질 지표"""

    def calculate(
        self,
        aggregated: AggregatedResult,
        sources: List[AgentResult]
    ) -> QualityMetrics:
        """품질 지표 계산"""

        return QualityMetrics(
            # 완전성: 모든 소스의 정보가 포함되었는지
            completeness=self._calc_completeness(aggregated, sources),

            # 일관성: 통합 결과 내 모순이 없는지
            consistency=self._calc_consistency(aggregated),

            # 합의도: 소스들 간 의견 일치 정도
            agreement=self._calc_agreement(sources),

            # 신뢰도: 결과의 전반적 신뢰 수준
            confidence=self._calc_confidence(aggregated, sources)
        )
```
