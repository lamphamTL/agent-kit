# Glossary

## Model fit

**Session purpose**
What a session is for, read from its first prompt. Exactly one of: Grilling,
Planning, Review, Verification, Simple task, Unclassified.
_Avoid_: intent, task type

**Grilling**
A session that interviews the user to stress-test a plan or idea, typically
started through a grilling skill (`grill-me`, `grill-with-docs`, `grilling`).

**Planning**
A session that produces a specification or a plan. Treated like Grilling.
_Avoid_: plannification

**Review**
A session that critiques existing work (code, documents, designs).

**Verification**
A session that checks work by running it: tests, guardrails, QA.

**Simple task**
A session whose purpose is on the explicit list of small jobs (small edits,
renames, lookups, Q&A, formatting, one-file fixes). Not a catch-all.

**Unclassified**
A session whose purpose matches no other category. Any model fits.

**Strong model**
A latest model whose tier is strong or frontier. Strength is a property of
the model, not of its provider: any provider's models (Claude, GPT, Gemini)
can be strong.

**Tier**
A provider-neutral capability level for a model, one of: light, average,
strong, frontier. A frontier model is a strong model, but a purpose rule lists
each tier it allows literally (Verification allows average and strong, not
frontier). Purpose rules allow tiers, never provider families.
_Avoid_: size, class

**Model family**
A provider's line of models at one capability level, across versions (for
example Opus, Sonnet, Haiku). A family is not a version.

**Latest model**
A model in the current generation of its model family: the highest
generation among that family's models in the model file. Sonnet 5 is a latest
model; Sonnet 4 is an old model. A generation is the vendor's own notion (for
GPT, 6.3 is the generation after 6.2). Being an average line (like Sonnet) does not
make a model old.
_Avoid_: newest, recent

**Old model**
A model from an earlier generation of its model family than the current one.

**Model file**
The data file, `model-fit.json`, that classifies models (model family,
generation, tier) across all providers. A committed default ships with the
plugin; a user's own model file overrides it entry by entry.

**Demand level**
How much model a session purpose requires. When a first prompt matches
several purposes, the highest demand level decides.

**Model fit**
Whether the session's model is allowed for its session purpose.
_Avoid_: model appropriateness
