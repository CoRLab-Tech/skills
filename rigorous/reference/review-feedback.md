# rigorous review-feedback

Act on code review comments **you received** on your own change. Reviewers are often right and sometimes wrong. Either way the code decides, not the tone of the comment. This is the receiving side of `critique`; the discipline echoes obra/superpowers' receiving-code-review.

## When to invoke

- A PR has review comments to address (human, bot, or an earlier `critique` run).
- The user pastes feedback and says "fix these".
- A review contains an item you don't understand or suspect is wrong.

Skip for reviewing someone else's code: that is `critique`.

## The contract

1. No change before every item is understood.
2. No suggestion accepted before it is checked against the code.
3. One item per change, tested, before the next.
4. Every item gets a reply: fixed, declined with evidence, or a question.

## Process

### 1. Collect and restate

List every item with a number, the file and line it points to, and a one-line restatement of what is being asked. Fetch comments from the PR (`gh pr view --comments`, `gh api repos/{owner}/{repo}/pulls/{n}/comments`) when given a number or link.

### 2. Ask first, if anything is unclear

If any item is ambiguous, stop and ask about **all** unclear items in one message before changing anything. Items interact; implementing 1, 2 and 6 while 4 is unclear usually means redoing 1, 2 and 6.

### 3. Verify each item against the code

| Question | How |
|---|---|
| Is the claim true? | Read the code at that line, run the repro the reviewer describes. |
| Is it true for *this* codebase? | Check STACK.md / PRINCIPLES.md; generic best practice loses to the project's posture. |
| Does the change break anything? | Grep callers, run the affected tests. |
| Is there a reason for the current code? | `git blame` and the PR that introduced it. |
| Does the reviewer have the full context? | Say what they may not have seen. |

### 4. Decide: accept, decline, or escalate

- **Accept** when the claim holds and the change is in scope.
- **Decline with evidence** when it is wrong, already handled, or breaks something. Cite the line, test, or grep result. Stay factual, not defensive.
- **YAGNI check** when the reviewer asks to "implement properly" (metrics, config, extension points): grep for real callers. If nothing uses it, propose deleting it instead of building it out.
- **Escalate** to the user when the item conflicts with a decision they made, or with another reviewer's item.
- **Can't verify** (needs prod data, a platform you don't have): say so and ask how to proceed. Don't guess.

### 5. Apply in order, one at a time

Blocking issues (broken behavior, security) first, then simple fixes (naming, imports), then structural changes. After each: run the affected tests, confirm green, then move on. A fix for a reported bug gets a regression test that you have seen fail first (law 7).

### 6. Reply per item

One line each: *Fixed in `<sha>`: <what changed>.* or *Not changed: <evidence>.* or *Question: <specific>.* On GitHub, answer inside the comment's own thread, not as one top-level comment. Don't resolve a thread for the reviewer unless asked.

If you pushed back and were wrong, say so in one line with what you found, and fix it.

## Don'ts

- No performative agreement ("great catch!", "you're absolutely right"). Restate the requirement, or just fix it.
- No batch: don't apply ten comments and run tests once.
- No scope creep: fixing the comment doesn't license cleaning the file.
- No silent skips: an unaddressed item is an unanswered item.

## Output

- A numbered table: item, verdict (fixed / declined / question), evidence or commit.
- The reply text per item, ready to post. Post nothing until the user approves it.
- Test result after the last change, and what was not re-verified.

## What review-feedback is not

- Not a code review (`critique`, `audit`).
- Not a license to ignore feedback. Declining needs evidence a reviewer can check.
- Not autopilot: replies go out only with the user's say-so.
