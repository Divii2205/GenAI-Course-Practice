# Screenshots — Week 3 · 03 Persistent AI Conversation History

Live run on 16 December 2026 with real Gemini answers. Server logs show which model replied and every step the server took.
No API key, password or connection string appears in any image. All data is synthetic.

## Browser (real React app in Edge)

**The page opens with one empty chat and its UUID.**

![The page opens with one empty chat and its UUID.](ui-01-start.png)

**Chat A: two messages, both sent with the same conversation id (see the request log).**

![Chat A: two messages, both sent with the same conversation id (see the request log).](ui-02-chat-a-two-messages.png)

**New Chat B: a new UUID and a blank transcript.**

![New Chat B: a new UUID and a blank transcript.](ui-03-new-chat-b.png)

**Chat B asks about A's preference: it does not know, because no A history is sent.**

![Chat B asks about A's preference: it does not know, because no A history is sent.](ui-04-chat-b-has-no-a-history.png)

**Back in chat A: the transcript is restored and the follow-up uses A's id.**

![Back in chat A: the transcript is restored and the follow-up uses A's id.](ui-05-switch-back-to-a.png)

**While waiting: Send, New Chat and the other chats are disabled. Click on another chat: blocked.**

![While waiting: Send, New Chat and the other chats are disabled. Click on another chat: blocked.](ui-06-switch-blocked-while-loading.png)

**The API returns 502: an error is shown, the question is marked 'not sent', and no fake reply appears.**

![The API returns 502: an error is shown, the question is marked 'not sent', and no fake reply appears.](ui-07-backend-502-error.png)

**After a browser refresh: saved chats are loaded back from MongoDB (bonus).**

![After a browser refresh: saved chats are loaded back from MongoDB (bonus).](ui-08-after-refresh.png)

**A saved chat reopened after the refresh: its messages come from GET /api/conversations/:id/messages.**

![A saved chat reopened after the refresh: its messages come from GET /api/conversations/:id/messages.](ui-09-reopen-saved-chat.png)

**Every request and the conversation id it carried.**

![Every request and the conversation id it carried.](ui-10-request-ids.png)


## API requests and responses

**Fresh id first turn**

![Fresh id first turn](api-01-fresh-id-first-turn.png)

**Second turn same id**

![Second turn same id](api-02-second-turn-same-id.png)

**Different id no messages from the first conversation**

![Different id no messages from the first conversation](api-03-different-id-no-messages-from-the-first-conversation.png)

**List conversations latest first**

![List conversations latest first](api-04-list-conversations-latest-first.png)

**Read an existing conversation**

![Read an existing conversation](api-05-read-an-existing-conversation.png)

**Read an unknown conversation expect 404**

![Read an unknown conversation expect 404](api-06-read-an-unknown-conversation-expect-404.png)

**Invalid id expect 400**

![Invalid id expect 400](api-07-invalid-id-expect-400.png)

**Server restarted process stopped and started again**

![Server restarted process stopped and started again](api-08-server-restarted-process-stopped-and-started-again.png)

**After a server restart same id history comes from mongodb**

![After a server restart same id history comes from mongodb](api-09-after-a-server-restart-same-id-history-comes-from-mongodb.png)

**Database w3 tutor memory 2 conversation 8 message**

![Database w3 tutor memory 2 conversation 8 message](api-11-database-w3-tutor-memory-2-conversation-8-message.png)

**Server log**

![Server log](api-server-log.png)

