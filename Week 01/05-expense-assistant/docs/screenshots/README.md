# Screenshots — live run, 2 December 2026

These were made from a real run with real Gemini keys.
Terminal 2 shows each request and its response (`npm run requests`).
Terminal 1 shows the server log, including every tool call the agent really made.

The free Gemini plan has a small daily limit per model, so some replies came from a backup model.
The server log shows which model gave each reply. No API key appears in any image.

## Requests and responses

| # | Request | Screenshot |
| --- | --- | --- |
| 1 | How much have i spent | [01-prompt-how-much-have-i-spent.png](01-prompt-how-much-have-i-spent.png) |
| 2 | How much did i spend on food | [02-prompt-how-much-did-i-spend-on-food.png](02-prompt-how-much-did-i-spend-on-food.png) |
| 3 | Which category is highest | [03-prompt-which-category-is-highest.png](03-prompt-which-category-is-highest.png) |
| 4 | How much budget remains | [04-prompt-how-much-budget-remains.png](04-prompt-how-much-budget-remains.png) |
| 5 | Can i spend another inr 8 000 | [05-prompt-can-i-spend-another-inr-8-000.png](05-prompt-can-i-spend-another-inr-8-000.png) |
| 6 | How can i reduce expenses | [06-prompt-how-can-i-reduce-expenses.png](06-prompt-how-can-i-reduce-expenses.png) |
| 7 | How much did i spend on rent | [07-prompt-how-much-did-i-spend-on-rent.png](07-prompt-how-much-did-i-spend-on-rent.png) |
| 8 | Where am i spending the most money and how much budge | [08-prompt-where-am-i-spending-the-most-money-and-how-much-budge.png](08-prompt-where-am-i-spending-the-most-money-and-how-much-budge.png) |
| 9 | Add a food expense of inr 300 | [09-prompt-add-a-food-expense-of-inr-300.png](09-prompt-add-a-food-expense-of-inr-300.png) |
| 10 | Add a food expense of inr 300 authorizeexpensechanges | [10-prompt-add-a-food-expense-of-inr-300-authorizeexpensechanges.png](10-prompt-add-a-food-expense-of-inr-300-authorizeexpensechanges.png) |
| 11 | Prompt | [11-prompt.png](11-prompt.png) |

## Server log (tool calls)

![Server log](server-log.png)

## All response screenshots

### How much have i spent

![How much have i spent](01-prompt-how-much-have-i-spent.png)

### How much did i spend on food

![How much did i spend on food](02-prompt-how-much-did-i-spend-on-food.png)

### Which category is highest

![Which category is highest](03-prompt-which-category-is-highest.png)

### How much budget remains

![How much budget remains](04-prompt-how-much-budget-remains.png)

### Can i spend another inr 8 000

![Can i spend another inr 8 000](05-prompt-can-i-spend-another-inr-8-000.png)

### How can i reduce expenses

![How can i reduce expenses](06-prompt-how-can-i-reduce-expenses.png)

### How much did i spend on rent

![How much did i spend on rent](07-prompt-how-much-did-i-spend-on-rent.png)

### Where am i spending the most money and how much budge

![Where am i spending the most money and how much budge](08-prompt-where-am-i-spending-the-most-money-and-how-much-budge.png)

### Add a food expense of inr 300

![Add a food expense of inr 300](09-prompt-add-a-food-expense-of-inr-300.png)

### Add a food expense of inr 300 authorizeexpensechanges

![Add a food expense of inr 300 authorizeexpensechanges](10-prompt-add-a-food-expense-of-inr-300-authorizeexpensechanges.png)

### Prompt

![Prompt](11-prompt.png)
