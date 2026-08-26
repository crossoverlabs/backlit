# Discovery and Research

Read this reference when starting from an idea, source material, or existing draft, and whenever drafting exposes a material knowledge gap.

## The purpose of discovery

Do not treat the author's first framing as complete. Substantial articles often begin as an intuition whose mechanism, significance, or boundary remains implicit. The interview should extract that hidden reasoning without taking ownership of the thesis away from the author.

"Relentless" means pursuing consequential uncertainty until the article is ready. It does not mean asking an exhaustive questionnaire or continuing after the outcome and evidence are genuinely sound.

## Interview in focused rounds

Ask a small number of high-value questions per round. Use each answer to decide what to ask next.

- Challenge abstractions: "What happened in the real system?"
- Challenge jargon: "What does that term mean here, and what mechanism does it name?"
- Challenge causality: "Why does that condition produce this behavior?"
- Challenge significance: "What goes wrong if the reader keeps their current model?"
- Challenge certainty: "What evidence supports that, and what would change your mind?"
- Challenge scope: "Where does this stop being true?"
- Challenge originality: "What do you understand differently after doing this work?"
- Challenge compression: "Which important step is hidden between those two statements?"

Summarize the emerging argument periodically. State what appears settled, what remains uncertain, and what seems contradictory so the author can correct misunderstandings early.

## Topics the interview must resolve

### Purpose

- Why does this article need to exist?
- Why is the author compelled to write it now?
- What should the reader understand by the end?
- What would make the article unsuccessful even if the prose were polished?

### Reader

- Who is the reader for this article?
- What do they already know?
- What do they probably believe incorrectly or incompletely?
- Which prerequisites can be assumed, and which need establishing?
- Why should this reader care about the outcome?

### Insight

- What observation, experience, or problem produced the idea?
- What changed the author's mind?
- What is absent, misunderstood, or poorly articulated elsewhere?
- Is the contribution a mechanism, distinction, design principle, argument, synthesis, or prediction?

### Technical model

- What components and causal relationships matter?
- Which constraints forced the design or behavior?
- Which alternatives were tried or rejected, and why?
- What tradeoffs, costs, and failure modes exist?
- Which examples make the mechanism observable?
- Can the reader transfer the model to an unfamiliar situation?

### Boundaries

- Where does the argument stop being true?
- Which conditions or workloads would change the conclusion?
- Which claims are opinion, inference, or still uncertain?
- What is deliberately out of scope?

### Candid voice

Read [author-voice.md](author-voice.md), then gather article-specific voice evidence alongside the technical model. Capture how the author relates to this subject, run the candid-explanation exercise, and record raw phrases before cleaning them. Ask which forms of informality or humor feel performed or unlike them. Treat every example as an available mode, not a new universal rule.

## Investigate by default

Research runs alongside the interview. Use the best available sources for the claim:

1. The actual implementation, tests, configuration, and runtime behavior
2. Repository history, commits, pull requests, issues, and design discussions
3. Official documentation, standards, specifications, and security advisories
4. Original research papers or first-party technical publications
5. Maintainer explanations and high-quality secondary analysis

Use secondary sources for orientation when useful, then verify consequential claims against primary material. If a necessary source is unavailable, say what cannot be verified and do not present it as settled.

Repository investigation should normally inspect the relevant code path, its callers, tests, history, and neighboring abstractions. Do not infer a system's behavior from a single file when the behavior is distributed.

External research should normally examine comparable systems or competing approaches when they clarify a design choice. Avoid collecting facts that do not affect the article's argument.

## Maintain a claim-evidence ledger

For each consequential assertion, record:

| Field | Meaning |
|---|---|
| Claim | The assertion the article may make |
| Kind | Verified fact, inference, author opinion, or unresolved |
| Support | Code, test, source, observation, or reasoning |
| Confidence | High, medium, or low, with the reason |
| Relevance | How the claim advances the reader outcome |
| Caveat | Boundary, counterexample, or uncertainty |

Do not overload the published article with every source in the ledger. Cite or link material that enables verification, attributes another person's work, supports a non-obvious factual claim, or gives the reader a valuable path deeper.

## Handle disagreement and contradiction

When research contradicts the author's recollection or thesis:

1. Present the conflicting evidence precisely.
2. Separate factual disagreement from difference in interpretation.
3. Ask whether the thesis should change, narrow, or explicitly argue against the source.
4. Update the brief and evidence ledger only after the author resolves the direction.

Never silently bend the research to preserve the initial thesis.

## Discovery readiness gate

Discovery is complete enough to create the article brief when:

- The outcome describes a meaningful reader transformation.
- The reader and starting mental model are concrete.
- The central insight or thesis is articulable and article-worthy.
- The causal or technical model is understood at the depth the article requires.
- Consequential claims have credible support or explicit uncertainty.
- Relevant alternatives, tradeoffs, and boundaries are known.
- Remaining unknowns are visible and do not undermine the planned argument.
