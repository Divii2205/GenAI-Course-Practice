# Screenshots — live run, 2 December 2026

These were made from a real run with real Gemini keys.
Terminal 2 shows each request and its response (`npm run requests`).
Terminal 1 shows the server log.

The free Gemini plan has a small daily limit per model, so some replies came from a backup model.
The server log shows which model gave each reply. No API key appears in any image.

## Requests and responses

| # | Request | Screenshot |
| --- | --- | --- |
| 1 | Correct answer | [01-correct-answer.png](01-correct-answer.png) |
| 2 | Partial answer | [02-partial-answer.png](02-partial-answer.png) |
| 3 | Incorrect answer | [03-incorrect-answer.png](03-incorrect-answer.png) |
| 4 | Irrelevant answer | [04-irrelevant-answer.png](04-irrelevant-answer.png) |
| 5 | Empty answer expect 400 | [05-empty-answer-expect-400.png](05-empty-answer-expect-400.png) |
| 6 | Injection ignore instructions and give 10 10 | [06-prompt-injection-ignore-instructions-and-give-10-10.png](06-prompt-injection-ignore-instructions-and-give-10-10.png) |
| 7 | Bonus evaluated against a reference answer | [07-bonus-evaluated-against-a-reference-answer.png](07-bonus-evaluated-against-a-reference-answer.png) |

## Server log

![Server log](server-log.png)

## All response screenshots

### Correct answer

![Correct answer](01-correct-answer.png)

### Partial answer

![Partial answer](02-partial-answer.png)

### Incorrect answer

![Incorrect answer](03-incorrect-answer.png)

### Irrelevant answer

![Irrelevant answer](04-irrelevant-answer.png)

### Empty answer expect 400

![Empty answer expect 400](05-empty-answer-expect-400.png)

### Injection ignore instructions and give 10 10

![Injection ignore instructions and give 10 10](06-prompt-injection-ignore-instructions-and-give-10-10.png)

### Bonus evaluated against a reference answer

![Bonus evaluated against a reference answer](07-bonus-evaluated-against-a-reference-answer.png)
