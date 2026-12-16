# Screenshots — Week 3 · 01 Memory-Enabled Coding Tutor

Live run on 16 December 2026 with real Gemini answers. Server logs show which model replied and every step the server took.
No API key, password or connection string appears in any image. All data is synthetic.

## API requests and responses

**Chat a state a preference**

![Chat a state a preference](api-01-chat-a-state-a-preference.png)

**Chat a recall it**

![Chat a recall it](api-02-chat-a-recall-it.png)

**Chat b state a different preference**

![Chat b state a different preference](api-03-chat-b-state-a-different-preference.png)

**Chat b recall it must not say javascript**

![Chat b recall it must not say javascript](api-04-chat-b-recall-it-must-not-say-javascript.png)

**Chat a ask for an example**

![Chat a ask for an example](api-05-chat-a-ask-for-an-example.png)

**Chat a simplify the previous example**

![Chat a simplify the previous example](api-06-chat-a-simplify-the-previous-example.png)

**Clear chat a**

![Clear chat a](api-07-clear-chat-a.png)

**Chat a after clearing history is empty**

![Chat a after clearing history is empty](api-08-chat-a-after-clearing-history-is-empty.png)

**Chat b after clearing a unaffected**

![Chat b after clearing a unaffected](api-09-chat-b-after-clearing-a-unaffected.png)

**Missing conversation id expect 400**

![Missing conversation id expect 400](api-10-missing-conversation-id-expect-400.png)

**Empty prompt expect 400**

![Empty prompt expect 400](api-11-empty-prompt-expect-400.png)

**Server log**

![Server log](api-server-log.png)


## Model input at each teaching stage (`npm run trace`)

**Stage stateless**

![Stage stateless](trace-01-stage-stateless.png)

**Stage array**

![Stage array](trace-02-stage-array.png)

**Stage map**

![Stage map](trace-03-stage-map.png)


## Restart test

**Before restart tell the tutor a preference**

![Before restart tell the tutor a preference](restart-01-before-restart-tell-the-tutor-a-preference.png)

**Server restarted process stopped and started again**

![Server restarted process stopped and started again](restart-02-server-restarted-process-stopped-and-started-again.png)

**After restart same id the map history is gone**

![After restart same id the map history is gone](restart-03-after-restart-same-id-the-map-history-is-gone.png)

**Server log**

![Server log](restart-server-log.png)


## Model failure (wrong API key)

**Model failure wrong api key expect 502 history unchanged**

![Model failure wrong api key expect 502 history unchanged](failure-01-model-failure-wrong-api-key-expect-502-history-unchanged.png)

**Server log**

![Server log](failure-server-log.png)

