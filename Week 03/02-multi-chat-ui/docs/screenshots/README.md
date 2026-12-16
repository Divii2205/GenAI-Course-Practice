# Screenshots — Week 3 · 02 Multi-Conversation Chat UI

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

**After a refresh: the local chat list is gone. Nothing is persisted, and none is claimed.**

![After a refresh: the local chat list is gone. Nothing is persisted, and none is claimed.](ui-08-after-refresh.png)

**Every request and the conversation id it carried.**

![Every request and the conversation id it carried.](ui-10-request-ids.png)

**Server log**

![Server log](ui-server-log.png)

