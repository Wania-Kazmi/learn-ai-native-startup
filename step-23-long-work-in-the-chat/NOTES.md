# Step 23: Long Work in the Chat: Tasks, Events and Confirmations

**Done when** *(mine to write, in my own words)*:

## My choices for this step

In a question dialog on 1 January 2027. Their rows are in `venture/docs/decision-log.md`. The first three were asked before my co-founder recommended anything.

- **Approval stays on Ledger Desk's review page** (this step's main decision). The chat may ask "Open the review page?" and open it. *(2 January 2027: since the try online, the chat gives the page's link at once and doesn't ask first. That is my co-founder's default, mine to confirm. Why: "Instruction 5". Approving hasn't moved.)*
- **A job is done when the week's check is done,** after minutes. The builder's answers and the review come after that, outside the job.
- **The app tells people of four moments by itself:** answers are needed, ready for review, the week is back, a week stopped.
- **My connector test may change** for the two new tools.

## My co-founder's case against my main choice

I kept the approval on the review page. The other side:

- Our reviewer has to leave the chat to approve, so a week may wait longer for its yes. One that gets none within 24 hours doesn't go back at all.
- The step's own example is an approval confirmed in the chat. Mine confirms the start of a check, so the most careful part of this step guards a smaller thing.
- Claude can show a real question with a box to tick, and the answer comes with our reviewer's own sign-in, as it does on the page. *(2 January 2027: online, Claude's chat on the web never showed the question. See "Instruction 5".)*

**My answer** *(mine to write)*:

## Where this differs from the step's text

- **The names.** The step's `start_close` is `start_week_check` here, because Ledger Desk checks a week and closes no books yet. There is no `approve_close` (my choice above).
- **What is confirmed is the start of a check.** So the step's tests of a sealed yes (another person, another company, something else asked, too late, sent twice) are on that tool.
- **In Claude, no check was started from the chat.** The step asks for a long job started, followed and approved in both apps, and for a picture of each with a task started and a confirmation asked. ChatGPT did the starting, the asking and the following. Claude never showed the question, so `claude.png` shows neither: that check was started on Ledger Desk's page, and followed by the week's status ("Instruction 5").
- **Nothing was approved online.** An approval stays on the review page, by my choice, and our made-up reviewer can't sign in there. The tests on my Mac cover it.
- **A job's ID isn't the run's own ID.** The step uses the run's ID as it is. It is made of the company, the week and a number, so it can be guessed, and MCP's page on Tasks says that an ID must be hard to guess. Here a seal follows it.
- **Notices go to an address the person's app gives, and no app may keep asking for them.** Each such question would wake the free database.
- **My co-founder drafted the list and the failing tests,** which the step asks me to write. Both wait for me to confirm or change.
- **The tests don't run in CI yet.** They run on my Mac; step 30 adds CI.

## Instruction 2: my list against the docs

The list is `venture/product/docs/long-work.md`. My co-founder read MCP's, Anthropic's, OpenAI's and the book's pages on 1 January 2027.

| The step's question | Answer |
| --- | --- |
| Is there an irreversible action I missed? | Three on the list ask nothing first. The answer that leaves no question waiting starts the second check at once. A receipt sent through a receipt link comes with a sentence of warning only. A bank export goes in at once, and only one fits a week. None of them sends a week back, because our reviewer still decides. Whether they should ask first is mine to decide (the list, "Mine to decide", 1, 8 and 11) |
| Does any event carry customer data it shouldn't? | No: the week, one line, how many questions, until when, and what can be done next. MCP's page on Events asks for no more than is needed to recognise the event. A test looks for payments, amounts, files, people and company names in them |

Which app supports what, and what it gets otherwise:

| | MCP's support table | The app's own pages | Without it |
| --- | --- | --- | --- |
| **Tasks** (Stable) | Claude on the web and Claude Code. Nothing said for Claude Desktop or ChatGPT | New chats in Claude, and Claude Code. Not for a tool that opens a screen, so the start tool opens none. OpenAI's pages don't mention Tasks | The job's ID, and `get_job_status` |
| **Events** (Beta) | ChatGPT, by webhook. Claude Code, by asking again and again or by keeping a line open | ChatGPT, by webhook only. Claude Code's terminal, as an experiment, and not yet for connectors added in Claude | The week's screen, `list_weeks` and `get_week_status`, when asked |
| **A question with a form** | Not in the table | Claude's chats on the web, the desktop and the phone, and Claude Code. OpenAI's page tells makers to use one, and doesn't say where ChatGPT shows it | The question and a code, in two calls |
| **Opening a page** | Not in the table | Claude's chats, and Claude Code | The link in the answer, as since step 21. Since the try online, every app gets that |

- **Which of these each app really says it can do** is in the online version's log: one line each time `start_week_check` is called. What was seen there, and what each app then did, is under "Instruction 5".
- **OpenAI's new rule for screens** (announced 30 November 2026): screens move to addresses of their own. My week's screen needs no change, because it keeps nothing in the browser and loads nothing from outside.

## Instruction 3: the failing tests

My co-founder's drafts of 2 January 2027, before any code: 51 failed and 13 passed. Of the 13, nine were step 21's tests of the connector. Of the other four, two are about our reviewer leaving after they approved, which step 19 had built already. The third is the week that starts by itself at its fallback time and names nobody, which step 19 built too. The fourth is our reviewer's link being offered to nobody else, which step 21 built. So all four passed because what they check was there already, and each still passes.

They are in `venture/product/test/long-work/`:

- `start.spec.ts`: a job at once, the same status through Tasks and `get_job_status`, and an app without Tasks;
- `confirm.spec.ts`: nothing without a yes, a yes that is someone else's, old, changed or sent twice, and the way in two calls;
- `events.spec.ts`: who may ask for what, what arrives, and who gets nothing more;
- `authority.spec.ts`: a builder or our reviewer removed or given another role while the week runs;
- `walls.spec.ts`: another company's job, status and notices.

## Instruction 4: the build

Built on 2 January 2027, and online since that day ("Instruction 5"). What it does, rule by rule, is in `venture/product/spec.md`, section 16.

- **Two tools** (`src/tools/long-work.ts`): `start_week_check` and `get_job_status`.
- **Everything else is in `src/long-work/`:** the seal, the question, the job's status, Tasks, Events, who asked to be told (one Durable Object for each company), and the sending.
- **The week's process** (`src/process/week-check.ts`) also knows who started it, and looks at their place in the company three times: before our reviewer is asked, when the approval is checked, and just before the week goes back. No step changed its name or its order. One of them now saves a third value, which by my co-founder's reading can't disturb a week that began before (`spec.md`, section 11.1, mine to confirm).
- **Migration 0006** lets the outbox hold notices. I ran it myself on the online database, before the first upload.
- **No new package.** The installed MCP package has no Tasks or Events of its own yet, so their few methods are written by hand from MCP's pages.

## The AI review of the first build, and what it changed

On 2 January 2027, before anything went online, my co-founder had nine AI readers go through the build. They read the code and the tests, and ran nothing. Each finding on the code was read again by a second reader, whose job was to refute it. They found 15 things in the code, which were 13 different ones, and 6 in the tests. None let one company see another's records, and none let a week go back without our reviewer.

| What was found | What changed |
| --- | --- |
| A week could start on the word of a builder who had left since, and could then only stop before the review. An active colleague couldn't start it either | Until the check starts, "I've sent everything" counts only while someone who said it may still say it. Otherwise the week reads as "not said yet", and a colleague says it |
| When a check couldn't be made right after the yes, the chat said it "had already started" and would take a few minutes, though it waited for the hourly check | The chat says the check "is about to start", until it is really made |
| A worker that only said "Checked" was told in the chat as a checked week | The week's record notes when a run made no check, and the chat then says "Not checked yet." Our reviewer was never asked on such a run: the process makes its own checks first |
| Ten minutes into a check, an app was told to ask again only every ten minutes. Claude's page asks for 30 seconds or less | Every 10 seconds for two minutes, then every 30 seconds until an hour and a half, then every ten minutes |
| A check held up for long still said "usually a few minutes" | After ten minutes it says that it takes longer than usual |
| For a week already checked on the older release, the answer said "recorded, and the check starts later" | It says that the week was checked already |
| A made-up job ID written with letters outside plain English, such as é, caused an error inside Ledger Desk, instead of "no such job" | Compared byte for byte, so it is an unknown job like any other |
| At 20 requests to be told, the person was told to try again later, which doesn't help | "End one first", and the answer says which limit it is |
| An app that can't renew its connection was promised a day of notices, and dropped after an hour | Its request ends with its connection, and the answer says so |
| The builder who started the check wasn't looked at again just before the week went back | They are, in the step that reads the stop switch |
| The notice "a week stopped" told AI apps that nothing went back, even when that isn't known yet | It says that the check ended without sending the week back, or that it isn't known yet |
| When the starter had left, nobody could find out why the week stopped | The company's people read why, in words that name nobody, in the week's status, the list of weeks, the screen and on the page. A job says it only when its own first check was never made; otherwise it says "Checked." and sends the reader to the week's status |
| After a disconnect and a reconnect within a day, old requests to be told worked again | Kept as it is, and written down as a limit (below): ending them would cost someone who only repaired a connection their news |

Found by my co-founder while fixing these: a reviewer who left in the moment between the approval's check and the send ended the week as "failed" with no clear reason. It now ends as "stopped on something a person must look at", and says that the reviewer left.

**Draft tests that were wrong, and corrected.** All four were my co-founder's own drafts of that day, not yet mine:

- "ends a wish after a day at most" expected a day for every app. It now expects the connection's own end for an app that can't renew.
- "is asked about less and less often" expected ten minutes after the first ten. It now expects 30 seconds for an hour and a half.
- "a changed seal" changed one character in the middle of the seal, which was a dot, so it never reached the signature or the time. Each of the three parts is now changed by itself, and the time is made later.
- "another company" used another person in another company, so it proved only the person. It now uses the same person in their other company.

**The six gaps in the tests** each have a test now: the starter removed after the approval is checked; why a week stopped; a yes tied to the company; the seal's time; a week said to be all sent before its export; and the stopped notice's words.

**The end-of-step review** (below, "Gilsdorf grades") then went over all of it again, in three rounds. What it changed that a person would notice:

- A week whose start is only recorded says "about to start" everywhere, and not only in the job. Once its check runs, the check's own first step records the start.
- Someone who left and was invited again says "I've sent everything" anew: what they said before they left doesn't count again.
- Where an app's answer to the question can't be read, the chat says so once, instead of asking again without end.
- A week whose bank export is in starts from the chat even when its own record couldn't say so.
- Nobody is sent to "Ledger Desk's reviewer" about a week that stopped because there is no reviewer.
- An app's old secret is deleted once it isn't used any more.

One more draft test was wrong and is corrected: "never says that a check has started before it has" failed the start just after the check was made, where it was in fact running.

For twelve of the fixes, my co-founder undid the fix and ran its test again: each test failed, as it should. Then every file was put back as it was.

**Tests, with what the try online changed** (2 January 2027, 19:33, on my Mac): 1,331 passed, with 1 expected failure and 1 skipped, in 71 files, and all ten type checks. Step 23's own: 83 in `test/long-work/` and 23 in `cofounder-tests/long-work-words.spec.ts`.

## Instruction 5: online, in Claude and ChatGPT

On 2 January 2027, with made-up data only. I ran the migration and said yes to the uploads: at 14:18, 14:34 and 15:28, and my last yes also covered small fixes that the try still needed that day, which went online at 18:43 and 21:12. My co-founder drove my own Claude and ChatGPT in my Chrome. Two new made-up weeks were used, because a week's check starts only once: 2026-W50 in ChatGPT and 2026-W49 in Claude.

| | ChatGPT (week 50) | Claude, in a chat on the web (week 49) |
| --- | --- | --- |
| **Says it can** (the log) | show a form and open a page; not follow a job | follow a job, show a form and open a page |
| **The question** | Shown, with its box not ticked. I let my co-founder tick it and press Accept for this made-up week | **Never shown.** Claude waited two minutes for my answer, four times, and then said that it got none. Nothing started, as it should be |
| **Starting the check** | In the chat. The check took 2 seconds | On Ledger Desk's page, where Claude itself sent me |
| **Following it** | **Fallback needed:** the job's ID. Asked "Is the check done?", ChatGPT used `get_job_status`: checked, 15 questions, until 4 January | By the week's status. Following a job by itself wasn't seen, because no check was started from there |
| **Being told** | **Worked.** Asked to, ChatGPT gave Ledger Desk an address, which proved itself. When week 49 was checked, ChatGPT wrote by itself about a minute later: 15 unanswered questions, and until when | Not for Claude's chats, by its own pages |
| **Approving** | Nowhere in a chat, by my choice | The same |

**The pictures.** `chatgpt.png`: the question, then the check started and done. `chatgpt-notice.png`: the news that came by itself. `claude.png`: the question asked and never shown; then, in a new chat, where the week stands after its check was started on the page. The first and the last are two pictures of my screen each, put one above the other.

**What the try found, and what changed the same day.** Each has a test. My co-founder undid all six changes for one run, all but the page's new sentence, and six tests failed, one for each. Then every file was put back:

| Found online | Changed |
| --- | --- |
| ChatGPT's connection ended after an hour, and it asked me to connect again. It never asks to stay connected, though it can renew. This was so since step 21, whose notes said otherwise | Ledger Desk's sign-in lets a known AI app that can renew stay connected, whether it asks or not. The page where a person allows the app says for how long. ChatGPT has renewed by itself since, at 15:58 and 18:02 |
| The question's box was marked as required, which Claude's page for connectors says not to do | It isn't any more. Claude still didn't show the question after that, so this wasn't the reason |
| Our reviewer's link came through the same kind of question, so in Claude they might have waited two minutes and got no link | The link stands in the answer again, in every app, as in step 21. It decides nothing, so it needs no yes |
| An open Claude chat asked every five minutes whether the tools had changed, which wakes the free database all day | Ledger Desk no longer says that they may change. In the two hours of log there are since then, Claude hasn't asked once |
| Asked "is the check done?", ChatGPT said yes and Claude "not yet", of the same kind of week | The status of a week that waits for answers says so: "Ledger Desk has been through it once and waits for the builder's answers". Asked again, Claude said that the week has had its first check and waits for 15 answers |
| The log showed only the notices that failed | One that arrives is logged too, by its ID and the address's host |

**Changed without a test of its own:** the words the AI reads about the start tool. They now ask it to say beforehand that a box should come, and where to start the check if none does.

**Checked once more, the same evening.** Three AI readers went over only what the try had changed: the code, the safety and the documents. Another three tried to refute each finding. They found 32 things, and 31 held up, all of them small. None let one company see another's records. Nineteen of them were sentences in these documents. In the code and its tests:

| What was found | What changed |
| --- | --- |
| The new words for a waiting week said that Ledger Desk "has been through it once" even when its run had ended without making the check, and only a receipt's question waited | Then the status, the list and the screen say "Not checked yet", as the job does |
| Right after the last answers are sent, the screen's top line still said that Ledger Desk waits for them | The line goes until the week is read again |
| The screen said twice that Ledger Desk waits for answers | The second line says only what happens after the two days |
| The page where a person allows an app said that the connection ends after 30 days without their use. It is the app's use that counts, and an app that tells them about their weeks uses it every day | The page says whose use counts, that disconnecting in the app ends it, and that signing out of Ledger Desk doesn't. The 30 days are now set in our own code |
| The start tool told every AI app to promise a box, though one that can't show a box never does | It names both ways |
| Two tests proved less than their names | The list, the status and the questions are now compared on a week that really waits, and a second reviewer is refused the first one's link |

With these undone for one run, all but the start tool's words, nine tests failed, and three faults put in on purpose were each caught. Every file was then put back, and the whole suite passed. This went online at 21:12.

**Not tried online:**

- the way in two calls, because both apps say that they can show a form;
- the three other notices;
- our reviewer's link, because our made-up reviewer can't sign in there;
- a check that takes minutes: the online version makes its check in one fixed step, with no live model, so the 2 seconds say nothing about a real one;
- whether an app's notices stop when a person disconnects it;
- Claude's question on the phone or in the desktop app, or with the chat's "Permission mode" button at anything else than "Auto", where it stood.

Why Claude didn't show it isn't known: its page says that an app that says it can "doesn't promise that a person sees the request".

## Known limits

- **In Claude's chat on the web the question didn't show** (2 January 2027), so a builder there waits two minutes, and is then sent to Ledger Desk's page, where the same start works. The tool's description now asks the AI to say beforehand that a box should come, and what to do if none does. Whether Claude then says it hasn't been seen.
- **In the way with two calls, nothing proves that the person said yes.** Our server sees only that the AI sent the code back. The tool is marked as one that can't be undone, so an app may ask by itself as well.
- **Stopping a job in the chat doesn't stop the check.** The chat says so before the check starts.
- **A week learns that our reviewer has left only when their 24 hours are over,** or when it is about to go back, and nobody else is asked in their place.
- **Nothing proves that a person asked to be told.** Our server sees only their AI app's request, made with their sign-in.
- **Ledger Desk learns that someone disconnected an app only if the app gives its connection back.** If it doesn't, their notices go on until the app's request ends, a day at most. Nobody has tried it yet.
- **Someone who disconnects an app and connects it again within a day** may still get the notices they asked for before.
- **An address is never told that its request ended.** Ledger Desk only stops posting there.
- **A notice can arrive twice.** It has the same ID both times, so an app can tell.
- **A company on the older release gets no notices,** because only a week's process writes them.
- **If the builder who started a week has left, the week stops,** even when another builder is still there. A person then has to look at it.
- **Our server can't see where an address leads.** An address must prove itself before it gets a notice. One that never asked gets only the request to prove itself, at most ten times a minute for each person in each company.
- **Real builders' notices wait** until `venture/docs/data-permission.md` names who receives them.

## Waiting for me

1. Confirm or change `venture/product/docs/long-work.md`, and write "Done when" and my answer above.
2. **Confirm or undo that a check can start from the chat.** It changes my choice of 29 December 2026 that "I've sent everything" stays on Ledger Desk's page (the decision log's row of 2 January 2027). Step 23's other defaults wait for me too, in `venture/product/spec.md`, "Mine to decide".
3. **Look at the three pictures before I commit them.** Both ChatGPT ones name my country, beside the time. Whether my country stays in my public files is still mine to decide.
4. **Instruction 5:** if I want to, one more try of Claude's question by myself: on my phone, in the desktop app, or with the chat's "Permission mode" button at something else than "Auto". It needs another made-up week.
5. **Instruction 6:** the talk-through. **Instruction 7:** accept or change the grades.
6. The practice questions, what I would do differently, and the reflection.

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 2 January 2027, for me to read and to accept or change. In each of three rounds, AI readers that could only read files graded this step, and another tried to refute each finding. My co-founder checked each one against the files and fixed what was real. No person has graded it, and no AI of another company has either.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 8.5 | 8.8 | 9.3 |
| Safety and privacy | 9.0 | 9.0 | 9.5 |
| Clarity for a reader | 8.0 | 8.5 | 9.0 |

The last round, in the academy's words: correctness 9.3/10, safety 9.5/10, clarity 9.0/10. Correctness is the average of the readers of the code and of the tests. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds. Nor is what the try online changed: it had a check of its own, without grades ("Instruction 5").

- **What they found:** 73 things in three rounds, of which 68 held up. None was serious: 21 were small faults, and 47 were sentences or tests slightly off. Each was fixed, or written down as mine to decide (`venture/product/docs/long-work.md`, "Mine to decide", 7 to 9) or as a known limit.
- **Correctness.** Each path of the yes, the job, the notices and the looks at who started the check was followed by hand and has a test.
- **Safety.** No way was found from one company to another's job, yes or notice, no yes that counts twice or for anything else, no removed person who still acts or is told, and no secret in a log or on the Queue.
- **Clarity.** The numbers agree across the documents and with the code, and the documents said plainly what nobody can prove, and that nothing of this step was online yet.
- **What held it below 9.5.** No test can show how the real Claude and ChatGPT speak to it. That was tried after this review: see "Instruction 5", with what it found. The rest was small: a few tests that proved less than their names, and a few sentences behind the code. All are corrected since.
