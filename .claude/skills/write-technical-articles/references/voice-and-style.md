# Voice and Style

Read [author-voice.md](author-voice.md) first, then use this reference for article-specific prose decisions.

## Preserve the author's voice

Write like a technically serious collaborator who knows the author's existing work. The voice should be:

- Direct and conversational without performing informality
- Opinionated when the opinion is grounded in implementation experience
- Plainspoken, with complexity carried by the ideas rather than ornate phrasing
- Concrete before abstract: begin with the real system, workflow, decision, or failure, then extract the principle
- Causal rather than merely descriptive
- Honest about alternatives, tradeoffs, uncertainty, and non-goals
- Comfortable using first person when the insight came from the author's work
- Structured with short, purposeful paragraphs

Do not imitate another writer's surface style. Learn from admired work at the level of reader movement, explanation, and evidence.

## Define technical depth correctly

Depth is not length, jargon, code volume, or an inventory of details. A deep explanation gives the reader enough of the causal model to reason beyond the supplied examples.

Depending on the topic, make clear:

- Which problem or constraint causes the mechanism to exist
- What happens internally and in what order
- Why it behaves that way
- Which assumptions the explanation relies on
- What changes when those assumptions change
- Where it fails or becomes a poor fit
- Which alternatives exist and how their tradeoffs differ
- How the important claims can be observed or verified

Do not simplify away the step that makes the behavior intelligible. Prefer one idea per sentence when the logic is dense, but preserve necessary qualifications and technical terms.

## Use examples as evidence

Examples should make an abstraction specific, expose a causal relationship, distinguish similar ideas, or test a claim.

- Prefer concrete examples drawn from the real implementation or motivating work.
- Use counterexamples and failure cases to clarify boundaries.
- When comparing approaches, hold the workload or criteria steady.
- Verify code snippets against the actual APIs and behavior when possible.
- Use diagrams or interactive explanations only when relationships are materially easier to understand visually.

An analogy creates intuition; it does not prove the mechanism. Return from the analogy to the actual system and state where the analogy stops working.

## Sustain interest through substance

Reader momentum should come from meaningful progression:

- Establish the need before presenting the mechanism.
- Introduce complexity when the reader has a reason to care about it.
- Let one resolved question reveal the next consequential question.
- Distribute real insight, surprising behavior, useful distinctions, or implications across longer pieces.
- Fulfill every promise made by the opening.

Novelty must be genuine: a counterintuitive mechanism, overlooked constraint, original synthesis, hard-earned distinction, or clearly articulated implication. Do not manufacture novelty or use cliffhangers to disguise thin material.

## Edit for clarity without sterilizing the voice

- Remove abstract phrasing when a concrete statement is more accurate.
- Split sentences that force the reader to hold unrelated ideas at once.
- Remove repetition that does not build stakes, rhythm, or contrast.
- Keep conversational words when they contribute to the author's natural cadence.
- Prefer strong verbs and specific nouns over adjective-heavy claims.
- Use headings to expose the argument, not to label generic buckets.
- Keep paragraphs focused, but do not enforce arbitrary sentence counts.

Avoid:

- Generic openings about a fast-moving industry or modern world
- Marketing superlatives unsupported by evidence
- Artificial rhetorical questions
- Decorative metaphors that compete with the technical model
- Throat-clearing and broad historical preambles
- Claims of simplicity that hide real complexity
- Formulaic transitions such as "let's dive in" when they do no argumentative work
- Conclusions that only recap headings
- Professionalized rewrites that remove a defensible opinion, genuine enthusiasm, revealing human detail, or memorable phrase merely to sound safer
