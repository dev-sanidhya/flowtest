# flowtest

Paste a voice flow and test conversations. FlowTest finds unreachable states, dead ends and missing fallbacks, then plays your scripted calls through the flow and shows where each one ends.

A voice flow that sounds natural can still trap callers: a state nobody can reach, a dead end with no way out, no fallback when the caller says something unexpected. Paste the flow (states, intents with their trigger phrases, transitions) and some test calls, and FlowTest lints the structure, then plays each test call through it and reports the path, the outcome and any fallbacks hit. Runs in your browser.

## Run it

Open `index.html`. No build step, nothing leaves the browser.

## Tests

```bash
node test.js
```

The tests load the same logic the page runs (`core.js`, embedded in `index.html`) and check it against hand-computed cases, edge cases and the built-in sample.

## Scope

Intent matching is by trigger phrases, as a stand-in for your real NLU. It tests the flow's logic, not the model.
