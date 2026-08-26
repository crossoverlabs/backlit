# Article Architecture

Read this reference after discovery is mature enough to create the article brief, and again when new evidence forces the argument to change.

## Create the article contract

Record the following in `article-brief.md` or its conversational equivalent:

- **Reason for writing:** Why this article needs to exist
- **Outcome:** "By the end, I want the reader to understand..."
- **Reader:** The specific audience for this article
- **Starting model:** What the reader already knows or likely believes
- **Ending model:** What the reader should understand afterward
- **Central thesis:** The article's main technical insight, argument, or distinction
- **Significance:** What changes once the thesis is understood
- **Scope:** What the article will and will not cover
- **Evidence:** The strongest experiences, implementations, examples, and sources
- **Boundaries:** Conditions, counterexamples, tradeoffs, and uncertainty
- **Voice posture:** How the author naturally relates to this subject: excited, skeptical, annoyed, generous, combative, reflective, amused, or something else
- **Candid voice evidence:** Raw phrases, judgments, metaphors, names, spoken explanations, and moments from the interview that sound unmistakably like the author
- **Presentation constraints:** Author-specific preferences for paragraph density, punctuation, first person, scanability, and other recurring prose choices
- **Open questions:** Anything still capable of changing the argument

The outcome is an internal governing constraint. It does not need to appear verbatim in the published article.

## Generate multiple narrative arcs

Present multiple genuinely different ways to move the reader from the starting model to the ending model. Do not produce the same outline with renamed headings. Usually three or four strong options are enough; offer fewer only when additional options would be artificial.

For each arc, provide:

- **Name and governing idea**
- **Reader entry point**
- **Progression of understanding**
- **Central technical peak or realization**
- **Resolution**
- **Strengths**
- **Risks or material it may obscure**
- **Evidence and examples it requires**

Recommend an arc and explain why, but let the author choose, modify, or combine options.

Useful arc families include:

- **Problem to design:** A concrete problem exposes constraints that make the design understandable.
- **Mental-model correction:** Begin with the common incomplete model, reveal where it fails, and build the more accurate model.
- **Implementation history:** Trace the original design, pressures that exposed its limits, alternatives considered, and the resulting architecture.
- **Principle first:** Establish a durable technical distinction, then show how it explains the implementation and its implications.
- **Experience to thesis:** Start with a real outcome or surprise, investigate why it happened, and derive a broader technical argument.
- **Competing constraints:** Show why individually attractive options fail to satisfy the full constraint set, then explain the chosen balance.
- **Argument and implications:** Establish a claim through evidence, address skepticism, and follow its consequences.

These are a repertoire, not templates. Choose the progression that makes the outcome feel earned.

## Build an argument outline

After the author selects an arc, define each proposed section with:

- **Question:** What reader question does this section answer?
- **Claim:** What does it establish?
- **Evidence:** Which implementation detail, example, comparison, experience, or source supports it?
- **Starting state:** What does the reader understand before the section?
- **Ending state:** What new model or capability do they have afterward?
- **Transition:** Why does the next section now become necessary?

Reject sections that merely contain related information. Every section must advance the reader transformation, supply required evidence, address important skepticism, or establish a necessary boundary.

Supporting points establish the thesis. Resulting points explore its consequences. A strong substantial article often needs both, but their order depends on the selected arc.

## Draft the provisional introduction

The provisional introduction is an early hypothesis about the article's best opening. It should:

- Establish only the context the intended reader needs
- Make the problem, stakes, or central tension concrete
- Promise an outcome the planned argument can support
- Suggest the article's distinctive insight without exhausting it
- Address major reader skepticism when necessary
- Take the shortest honest path into the article

Do not manufacture suspense, exaggerate novelty, or open with generic industry commentary. A hook is useful only when the article fulfills it.

Choose the opening mode from the title, reader entry point, and article outcome. A title may already provide enough intrigue, making a short orientation-first opening stronger than an argument hook. Other articles may need a concrete example, unexpected claim, or narrative entry. Do not force one opening pattern onto every article.

The opening should reflect the article's actual voice posture. An ambitious thesis may support an audacious opening; a careful technical correction may need a quieter observation. Do not convert a candid tendency observed in one article into a required opening pattern for every article.

When the opening claims that a new development changes an established tradeoff, make the causal bridge explicit. State the assumption that justified the old tradeoff, explain what changed, and show why that change matters. Do not jump directly from describing the old options to announcing that their assumptions no longer hold.

Mark the introduction as provisional in the working state. After drafting the body, rewrite it around what the article actually proves, where its strongest insight emerged, and what skepticism the finished argument can answer.

## Plan the ending without forcing a conclusion section

The ending must resolve the promised transformation. It may compress the article into a durable principle, expose the most important implication, clarify what should change, or identify where the reader should continue.

Do not add a conclusion merely to repeat section summaries. Choose the form after the body reveals what the article was ultimately about.
