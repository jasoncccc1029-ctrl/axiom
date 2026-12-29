"""Workflow templates. P0 probe remains available; P1/P2 add lesson_pack."""

from __future__ import annotations

from dataclasses import dataclass

from app.workflow.curriculum import TRIGONOMETRY_SECTIONS


@dataclass(frozen=True)
class TemplateStep:
    step_key: str
    role_id: str
    depends_on: tuple[str, ...] = ()
    artifact_kind: str = "probe"


@dataclass(frozen=True)
class WorkflowTemplate:
    template_id: str
    steps: tuple[TemplateStep, ...]


P0_PROBE = WorkflowTemplate(
    template_id="p0_probe",
    steps=(
        TemplateStep("understand", "fake", artifact_kind="understanding"),
        TemplateStep("plan", "fake", depends_on=("understand",), artifact_kind="plan"),
        TemplateStep("work_a", "fake", depends_on=("plan",), artifact_kind="work_a"),
        TemplateStep("work_b", "fake", depends_on=("work_a",), artifact_kind="work_b"),
        TemplateStep("work_c", "fake", depends_on=("work_b",), artifact_kind="work_c"),
        TemplateStep("deliver", "fake_deliver", depends_on=("work_c",), artifact_kind="delivery"),
    ),
)


def _lesson_pack_steps() -> tuple[TemplateStep, ...]:
    steps = [
        TemplateStep("understand", "understand", artifact_kind="understanding"),
        TemplateStep("plan", "planner", depends_on=("understand",), artifact_kind="plan"),
        TemplateStep("research", "research", depends_on=("plan",), artifact_kind="research"),
    ]
    previous = "research"
    for item in TRIGONOMETRY_SECTIONS:
        key = f"content.{item['key']}"
        deps = (previous,) if previous == "research" else (previous, "research")
        math_key = f"math_verify.{item['key']}"
        structural_key = f"structural_verify.{item['key']}"
        critic_key = f"critic.{item['key']}"
        steps.append(TemplateStep(key, "content", depends_on=deps, artifact_kind="section"))
        steps.append(TemplateStep(math_key, "math_verify", depends_on=(key,), artifact_kind="math_report"))
        steps.append(
            TemplateStep(
                structural_key,
                "structural_verify",
                depends_on=(math_key,),
                artifact_kind="structural_report",
            )
        )
        steps.append(
            TemplateStep(critic_key, "critic", depends_on=(structural_key,), artifact_kind="critic_report")
        )
        previous = critic_key
    steps.append(TemplateStep("assemble", "assemble", depends_on=(previous,), artifact_kind="markdown_pack"))
    steps.append(TemplateStep("final_verify", "final_verify", depends_on=("assemble",), artifact_kind="final_report"))
    steps.append(TemplateStep("deliver", "deliver", depends_on=("final_verify",), artifact_kind="delivery"))
    return tuple(steps)


LESSON_PACK = WorkflowTemplate(template_id="lesson_pack", steps=_lesson_pack_steps())

TEMPLATES = {
    P0_PROBE.template_id: P0_PROBE,
    LESSON_PACK.template_id: LESSON_PACK,
}


def get_template(template_id: str) -> WorkflowTemplate:
    template = TEMPLATES.get(template_id)
    if template is None:
        raise KeyError(template_id)
    return template
