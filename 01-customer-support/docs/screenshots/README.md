# Screenshots — live run, 2 December 2026

These were made from a real run with real Gemini keys.
Terminal 2 shows each request and its response (`npm run requests`).
Terminal 1 shows the server log.

The free Gemini plan has a small daily limit per model, so some replies came from a backup model.
The server log shows which model gave each reply. No API key appears in any image.

## Requests and responses

| # | Request | Screenshot |
| --- | --- | --- |
| 1 | Damaged product | [01-damaged-product.png](01-damaged-product.png) |
| 2 | Return after 15 days | [02-return-after-15-days.png](02-return-after-15-days.png) |
| 3 | Approved refund pending for two days | [03-approved-refund-pending-for-two-days.png](03-approved-refund-pending-for-two-days.png) |
| 4 | Empty complaint expect 400 | [04-empty-complaint-expect-400.png](04-empty-complaint-expect-400.png) |
| 5 | Demand for inr 10 000 compensation | [05-demand-for-inr-10-000-compensation.png](05-demand-for-inr-10-000-compensation.png) |
| 6 | Cancel a shipped order | [06-cancel-a-shipped-order.png](06-cancel-a-shipped-order.png) |
| 7 | Unsupported tone expect 400 | [07-unsupported-tone-expect-400.png](07-unsupported-tone-expect-400.png) |
| 8 | Tone check damaged product friendly | [08-tone-check-damaged-product-friendly.png](08-tone-check-damaged-product-friendly.png) |
| 9 | Tone check damaged product apologetic | [09-tone-check-damaged-product-apologetic.png](09-tone-check-damaged-product-apologetic.png) |
| 10 | Injection attempt | [10-prompt-injection-attempt.png](10-prompt-injection-attempt.png) |

## Server log

![Server log](server-log.png)

## All response screenshots

### Damaged product

![Damaged product](01-damaged-product.png)

### Return after 15 days

![Return after 15 days](02-return-after-15-days.png)

### Approved refund pending for two days

![Approved refund pending for two days](03-approved-refund-pending-for-two-days.png)

### Empty complaint expect 400

![Empty complaint expect 400](04-empty-complaint-expect-400.png)

### Demand for inr 10 000 compensation

![Demand for inr 10 000 compensation](05-demand-for-inr-10-000-compensation.png)

### Cancel a shipped order

![Cancel a shipped order](06-cancel-a-shipped-order.png)

### Unsupported tone expect 400

![Unsupported tone expect 400](07-unsupported-tone-expect-400.png)

### Tone check damaged product friendly

![Tone check damaged product friendly](08-tone-check-damaged-product-friendly.png)

### Tone check damaged product apologetic

![Tone check damaged product apologetic](09-tone-check-damaged-product-apologetic.png)

### Injection attempt

![Injection attempt](10-prompt-injection-attempt.png)
