"""Built-in high-school trigonometry curriculum for the lesson_pack template."""

from __future__ import annotations

TRIGONOMETRY_SECTIONS: tuple[dict[str, object], ...] = (
    {
        "key": "acute_ratios",
        "title": "銳角三角比",
        "points": ["對邊、鄰邊、斜邊", "sin、cos、tan 定義", "特殊角 30°、45°、60°"],
    },
    {
        "key": "unit_circle",
        "title": "單位圓與弧度",
        "points": ["角度與弧度互換", "單位圓上的正弦餘弦", "象限與正負號"],
    },
    {
        "key": "graphs",
        "title": "三角函數圖形",
        "points": ["y=sin x 與 y=cos x", "週期與振幅", "y=tan x 的漸近線"],
    },
    {
        "key": "identities",
        "title": "基本恆等式與誘導公式",
        "points": ["sin^2+cos^2=1", "誘導公式", "奇偶性"],
    },
    {
        "key": "sum_diff",
        "title": "和差角與二倍角",
        "points": ["和角公式", "差角公式", "二倍角公式"],
    },
    {
        "key": "applications",
        "title": "正弦定理、餘弦定理與應用",
        "points": ["正弦定理", "餘弦定理", "簡易測量應用"],
    },
)


def section_keys() -> list[str]:
    return [str(item["key"]) for item in TRIGONOMETRY_SECTIONS]


def section_by_key(key: str) -> dict[str, object] | None:
    for item in TRIGONOMETRY_SECTIONS:
        if item["key"] == key:
            return item
    return None
