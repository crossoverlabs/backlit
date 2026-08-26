---
name: write-technical-articles
description: Develop substantial technical articles from a rough idea, source material, or existing draft through deliberate interviewing, default technical research, argument design, section-by-section drafting, and rigorous revision. Use for technical vision, architecture rationale, conceptual deep dives, design explanations, and experience-backed arguments. Do not use for tutorials, documentation, release announcements, migration guides, changelogs, or routine updates.
---

# Write Technical Articles

Help the author move a complex technical model from their mind into the reader's mind without losing causality, constraints, nuance, or original perspective.

The skill must earn the right to draft. Interview and investigate until the article has a defensible purpose, reader transformation, technical model, evidence base, and narrative direction.

## Qualify the work

Use this skill when the value of the article comes from substantial original reasoning, explanation, or perspective. Suitable work includes:

- Technical vision and strategy
- Architecture and design rationale
- Conceptual or implementation deep dives
- Experience-backed technical arguments
- Explanations of why a system works or was designed a certain way
- Retrospectives that extract meaningful technical lessons

Do not use it for step-by-step tutorials, documentation, API references, releases, migrations, changelogs, or routine project updates. Length alone does not make an article substantial. For a hybrid request, use this skill only when the primary purpose is to convey an original technical model or argument.

## Establish the starting state

Accept three entrypoints:

- **Rough idea:** Begin a deliberate interview and investigation. Do not draft from the initial prompt.
- **Source material:** Inventory the notes, code, conversations, issues, or research, then interview the author to uncover the article within them.
- **Existing draft:** Diagnose its apparent outcome, reader, thesis, arc, technical claims, missing evidence, and shallow areas before proposing a substantial rewrite.

Before discovery and investigation, read [discovery-and-research.md](references/discovery-and-research.md).

## Follow the gated workflow

1. **Discover and research.** Interview relentlessly, investigate relevant repositories and external primary sources by default, and collect candid language from the author rather than inferring voice only from polished articles.
2. **Create the article brief.** Define the outcome, reader, starting and ending mental models, thesis, scope, significance, boundaries, and claim-evidence map.
3. **Present multiple arcs.** Offer genuinely different reasoning strategies, recommend one with reasons, and let the author choose or combine them.
4. **Build the argument outline.** Map the question, claim, evidence, reader change, and transition for every section.
5. **Draft a provisional introduction.** Treat it as a working hypothesis and compass, not final prose.
6. **Draft one section at a time.** Research the current section, run the candid-explanation exercise, draft and revise it, then reread the accumulated article through that section before presenting it. Approval advances the argument; it does not freeze wording that later needs revision for whole-article coherence.
7. **Resolve the article.** After the body, draft the ending and rewrite the introduction around what the article actually delivers.
8. **Review the complete article.** Apply small local improvements directly, but propose structural changes before making them.

Before creating the brief, arcs, outline, or provisional introduction, read [article-architecture.md](references/article-architecture.md).

Before drafting or rewriting prose, read [author-voice.md](references/author-voice.md), [voice-and-style.md](references/voice-and-style.md), and [section-drafting.md](references/section-drafting.md).

Before reviewing the complete article, reread [author-voice.md](references/author-voice.md) and read [whole-article-review.md](references/whole-article-review.md).

## Respect approval gates

Do not begin body drafting until the author has approved:

1. The article brief
2. An arc or deliberate combination of arcs
3. The argument outline
4. The provisional introduction as a working direction

Only explicit approval advances from one section to the next. Feedback means revise the current artifact or section.

Approval does not freeze the argument. When later research or drafting exposes a contradiction, stronger insight, missing prerequisite, or broken transition, pause and propose updates to the brief, outline, or approved sections.

Approval also does not freeze prose. During later drafting and whole-article review, revise approved wording when needed to remove repetition, repair causal flow, or make the article read as one piece. Preserve the approved claim, evidence, and argumentative purpose unless the author approves a structural change.

## Keep durable working state

When the author supplies an article workspace, maintain:

- `article-brief.md`: current stage, outcome, reader, thesis, scope, boundaries, claim-evidence map, article-specific voice posture, candid voice evidence, arc options, selected arc, outline, decisions, and open questions
- `research.md`: source ledger, repository findings, contradictions, claim classifications, and confidence
- The article draft: only approved or explicitly provisional prose

If no writable workspace is available, maintain the equivalent state in the conversation and keep it visible to the author. Do not rely on hidden conclusions that the author has not seen.

## Preserve these invariants

- The outcome is the author's reason for writing, expressed as a specific change in the reader.
- The reader and their starting knowledge are chosen per article, never globally assumed.
- Research tests and sharpens the author's thesis; it does not replace the article with a survey.
- Distinguish verified fact, inference, author opinion, and unresolved uncertainty.
- Return material contradictions to the author instead of silently resolving them.
- Simplify the reader's path through the logic, not the logic itself.
- Use examples and analogies to build understanding, never as substitutes for the real mechanism.
- Choose the article shape from its outcome. Tutorial progression and interactive exposition are optional techniques, not defaults.
- Preserve the author's authentic, direct, experience-grounded voice.
- Treat candidness as truthful expression, not a quota for jokes, slang, bold claims, or eccentric openings.
- Record and enforce author-specific presentation constraints such as paragraph density, first-person preference, punctuation dislikes, and desired scanability. Do not turn them into universal writing rules.
- Make structural changes only after explaining and receiving approval for them.
