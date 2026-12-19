---
name: humanize
description: Use when text sounds AI-generated, generic, stiff or padded and should read like a person wrote it, or when the user asks to humanize, de-slop or tighten the voice of prose, docs, posts, emails or interface copy without changing its meaning.
---

# Humanize

Find the parts of a text that sound machine-written and rewrite them. Keep the author's facts, meaning and voice.

The aim is better writing for the reader. Do not promise that the result will pass an AI detector, and do not judge from style alone whether a person or a model wrote something. People use every pattern below too.

## Rules

1. **Add nothing.** No new facts, numbers, names, quotes, sources, examples, opinions, feelings or personal experience. Do not invent an anecdote to make a text feel human.
2. **Lose nothing that matters.** Keep every claim, condition, warning and degree of certainty. "May reduce" does not become "reduces".
3. **Ask when a sentence is empty.** If a claim is vague and the text holds no detail to replace it, cut it when it carries no meaning. Otherwise keep it plain and list what the author could supply.
4. **Keep the author's voice.** Their dialect, humor, bluntness, jargon and odd habits stay. Plain is not the same as casual: do not add slang, jokes, typos or contractions the author would not use.
5. **Leave protected text alone:** quotations, legal and safety wording, code, commands, names, links, citations, and placeholders such as `{name}` or `%d`.
6. **Change only what needs it.** If a sentence already works, leave it. If the whole text is fine, say so.

## Steps

### 1. Read for purpose

Read the whole text. Work out who it is for, what they should know or do afterwards, and how formal it needs to be.

Learn the voice from the most natural passages, or from other writing by the author if you have it. Note sentence length, favorite words, how they address the reader, and punctuation. With nothing to go on, use plain, direct English and say so.

List the facts, numbers, names and conditions. You will check against this list at the end.

### 2. Mark the tells

Use the list below. One instance is rarely a problem; look for clusters and repetition. Look at the whole text too, because paragraphs that all have the same length and shape are a tell that no single sentence shows.

### 3. Rewrite

- Find the point of each paragraph, and say it the way the author would say it aloud to one reader.
- Fix the structure before the words. Cut repeated points and announcements, then edit what remains.
- Prefer the specific detail that is already in the text to the adjective that sits near it.
- Let sentence length follow the thought. Do not alternate short and long for effect.
- Do not swap one stock word for another. "Utilize" to "leverage" fixes nothing.

### 4. Check

Do this every time, against the original:

- [ ] Every item on your list of facts is still there and unchanged
- [ ] Nothing appears that was not in the original
- [ ] Hedges, conditions and warnings have the same strength
- [ ] Protected text is identical, character for character
- [ ] It still sounds like the author, not like you
- [ ] The rewrite did not bring in new tells
- [ ] It suits its place: length limits, format, tone

Fix what fails, and check those sentences again.

### 5. Deliver

Give the rewritten text first. Then add, briefly, the main changes and any questions for the author. If asked only to review, give the marked passages and suggestions, and change nothing.

## Common tells

### Saying something matters instead of saying what it does

> Before: Our new export feature represents a significant step forward in how teams work with their data, saving reports as CSV or PDF.
>
> After: You can now export reports as CSV or PDF.

### Announcing the point

> Before: When it comes to backups, it is worth noting that there is one key thing to understand: they only run while the laptop is awake.
>
> After: Backups only run while the laptop is awake.

### Knocking down a claim nobody made

"It's not just X, it's Y" sets up a contrast to sound deep.

> Before: This isn't just a recipe box. It's a whole new way to think about dinner, with three meals delivered every Monday.
>
> After: The box brings three meals every Monday.

### Lists of three by reflex

Three items appear because three sounds complete, and at least one is filler.

> Before: The workshop is practical, engaging and impactful, and you will leave with a finished budget.
>
> After: You will leave the workshop with a finished budget.

### Trailing "-ing" commentary

A clause at the end explains the importance of what was just said.

> Before: The library now closes at 9 p.m. on weekdays, reflecting its ongoing commitment to serving the community.
>
> After: The library now closes at 9 p.m. on weekdays.

### Inflated words

Look for "leverage", "robust", "seamless", "delve", "landscape", "foster", "elevate", and "serves as" where "is" would do.

> Before: The gateway serves as a robust solution for facilitating seamless communication between the two services.
>
> After: The two services talk to each other through the gateway.

### Unnamed authorities

> Before: Experts widely agree that short meetings are more productive.
>
> After: Short meetings are more productive. *(Question for the author: is this your own view, or is there a source to cite?)*

Do not supply a source yourself.

### Stacked hedges

Keep the doubt, and say it once.

> Before: There is perhaps some chance that Tuesday's outage might possibly be linked to the new router.
>
> After: The new router may be linked to Tuesday's outage.

### A closing that repeats the opening

> Before: In conclusion, by choosing the right tire pressure, you can ensure a smoother, safer and more enjoyable ride.
>
> After: *(Cut it, if the text has already said this. End on the last useful point.)*

### Decoration in place of structure

Bold on every other phrase, a heading over each short paragraph, emoji as bullets, dashes in most sentences, and lists of fragments that should be one sentence.

> Before: **Timing:** Friday. **Location:** Room 4. **What to bring:** your laptop.
>
> After: We meet on Friday in Room 4. Bring your laptop.

Keep lists and headings that help someone scan steps or reference material.

### Chat residue

"Certainly!", "Great question", "I hope this helps", "Here is a revised version". Remove it from anything meant to be published.

## Interface copy

For strings in an app or site:

- Find the text where the project keeps it: localization files first, then literals in the views. Include errors, empty states, notifications and store listings if the request covers them.
- Name the action and its object on buttons: "Create invoice", not "Get started".
- Errors say what happened and what to do next. Use only causes and remedies the code supports.
- Keep keys, placeholders, plural forms and markup unchanged, and respect the space available.
- Change the source language only. List the changed keys so translations can be updated.
- Search for tests and code that match on the old text before you change it, and run the project's tests afterwards.

> Before: Oops! Something went wrong while saving your note. Please try again.
>
> After: Your note wasn't saved. Try again.

For many strings, show a few before and after pairs first, so the author can correct the voice before you do the rest. If you cannot ask, continue and report every change.
