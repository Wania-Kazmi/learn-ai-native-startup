# The review desk: what it does, exactly

> **Status (11 December 2026).** A prototype for a hackathon. Everything in it is made up: the builder, the bank lines, the receipts, the messages. Every bookkeeping rule here is a draft by my co-founder (Claude Code). No accountant has checked any of it. Where I had not yet decided something, the draft takes the choice that asks instead of filling, and section 2 lists each of those choices so I can change them.

## 1. The promise

A builder gives one week of records: a bank export, photos of receipts, and the few messages that matter. For each bank line the desk fills three fields:

- **What for**: what the payment bought.
- **Site**: which house it was for.
- **Category**: which of the builder's ten categories it belongs in.

A field is filled only when a named rule fires and can show the exact words it rests on. If no rule fires, the field is a **question**. If two pieces of evidence disagree, the field is a question. The desk never fills a field from a payee's name, from habit, or from the closest fit.

The builder gets back one spreadsheet with two tabs: checked payments, and questions to answer. Every bank line is on it, in the bank's order, and the totals equal the bank export.

The desk does not post to any books, pay anyone, prepare a tax filing or sign off accounts. It is only as right as the papers it is given: never guessing is not the same as never being wrong.

**A guess** means a value with nothing shown behind it.

## 2. Choices made where the three design documents disagreed

"Default" means my co-founder chose the safer option and I have not confirmed it yet. Each one is mine to change.

| # | The difference | Choice | Who chose |
| --- | --- | --- | --- |
| 1 | What "Checked" means | All three fields rest on evidence. Whether a person has looked is a separate fact ("Looked at") and never blocks the download | Default |
| 2 | May a line be Checked from the bank's own words alone | Yes, only through the fixed table in section 8, each row marked draft, and shown as "Bank's words only" | Default |
| 3 | Receipts that add up to one payment (groups), and one payment split by amounts | Left out of version 1. The desk never adds receipts together and never splits an amount | Default |
| 4 | A cost for two or more sites | The value "Shared between sites". The desk fills it only when one paper names two or more sites; the builder may also answer "More than one site". Nobody splits the amount | Default |
| 5 | A bill that says part was paid before | The bank amount must equal the amount still to pay (the bill's written balance, or its total if it writes none) | Default |
| 6 | A slip marked "paid in cash" | The desk never links it to a bank line. It is listed under "Receipts with no bank payment". A reviewer may still link it by hand, within its total, and the difference stays on the screen | Default |
| 7 | A cash withdrawal equal to the cash a bill says it received | One yes or no question that quotes the bill. Nothing is filled before "Yes" | Default |
| 8 | A cash withdrawal on the builder's word, with no paper | The answer fills What for and Site. Category stays "None of these", with the note that a paper is needed | Default (strict) |
| 9 | How a message is tied to a payment | Only three ways: it is the caption of a linked receipt's photo, it states a number that agrees, or it states the exact amount. Never by a payee's name alone | Default |
| 10 | Which messages can fill a field | Only a statement of something that happened, from the builder's side (owner, site supervisor, office). A plan, a request or a promise fills nothing | Default |
| 11 | A message never sets a category | True in version 1 | Default |
| 12 | Two receipts fit one payment | Nothing is linked and no field is filled, even when both receipts agree. One question settles it | Default |
| 13 | The same paper photographed twice | Same supplier, number, date and total count as one paper | Default |
| 14 | A final payment from a client | The desk asks whether the work was finished. It does not settle the category from a message | Default |
| 15 | How many questions per payment | A link question holds back every other question on that payment. Otherwise at most two questions, shown as one card | Default |
| 16 | Where answered questions go | They stay on tab 2 with the answer and who entered it | Default |
| 17 | What a reviewer's correction needs | A basis: a paper, a message, the bank line, or "the builder told me" | Default |
| 18 | Sample messages | Plain English, amounts in digits | Default |
| 19 | Receipt pictures | Drawn by the app from the sample records, each marked "made-up sample" | Default |
| 20 | Who wrote the expected answers for the score | My co-founder drafted them from the papers before the matching code. The page says so, and says I have not confirmed them and no accountant has checked them | A fact, not a choice |

## 3. Words

| Word | Meaning |
| --- | --- |
| Bank line | One row of the bank export. Never changed, merged or removed |
| Paper | A receipt, invoice, bill, slip or sheet in a photo |
| Reading | What was read from a paper: typed by hand today, recorded from an AI run later. A reading never holds a What for, Site or Category |
| Linked | A paper the desk, the builder or the reviewer has attached to a bank line |
| Tied | A message attached to a bank line |
| Supported | A field with a value, a rule and quoted evidence |
| Question | A field with no value. It never holds a "likely" value |
| Checked | All three fields of a line are supported |
| Waiting | At least one field is a question |
| Looked at | A person accepted the line. Separate from Checked |
| Draft | A bookkeeping rule no accountant has checked. Shown wherever a field rests on one. *(31 December 2026, my co-founder's note: no accountant has checked any of the eighteen rules. Eight of them only repeat what a paper, a message, the bank's words, the builder or our reviewer says, so the desk doesn't count them as bookkeeping rules and shows no draft mark. Two of the ten marked ones, SITE-R and SITE-M, also only repeat what a paper or a message says. Where that line belongs is a question for my accountant: step 14's notes.)* |

Money is held as a whole number of the smallest unit (85,000.00 is 8,500,000) and never as a fraction. A day is written `2026-11-23`. No currency sign is shown.

## 4. Constants

`DATE_WINDOW_DAYS = 3` (calendar days, either way). `FAR_DAYS = 31`.

## 5. Importing the bank export

`importBankCsv(text, { fileName, dateOrder? })` returns `{ ok: true, export }` or `{ ok: false, problems }`. Each problem names a row and a field. One bad row refuses the whole file, because the totals could no longer be proved. The import never skips, repairs or merges a row.

- **Layout.** Optional heading rows, then a header row, then one row per bank line, then an optional closing row. The header row is the first row that has a `Date` cell and a `Description` cell. It must also have `Debit` and `Credit`, and may have `Balance`.
- **Heading rows** are kept as text. A heading row whose first cell reads "Opening balance" gives the opening balance from its second cell. A row whose first cell reads "Closing balance", before the header or after the last bank line, gives the closing balance. *(my co-founder's, 31 December 2026)* So does a row with a date like a payment's, when its description says exactly "Opening balance" or "Closing balance"; "Balance brought forward" and "Balance carried forward", with or without the word "balance", say the same, and so do "b/f" and "c/f". Such a row is never a payment. Every day in it is passed over, a value date too, and what is left must be one amount. Above the header row the description names a balance only when the row's Date cell holds a day.
- **A bank line** needs a date, a description that is not empty, and exactly one of debit or credit. The amount must be above zero with at most two decimals.
- **Dates.** `2026-11-23` and `23 Nov 2026` are read as written. `23/11/2026` is read only when the order is proved: some row has a first number above 12 (day first) or a second number above 12 (month first), and no row says the opposite. If the file does not prove it and `dateOrder` is not given, that is a problem: the desk does not guess day and month.
- **What else refuses a file.** *(my co-founder's, 31 December 2026)* Each of these can move an amount to another line or lose a row without a sign, so the file is refused and the row named: a quotation mark out of place, or a cell that runs over more than one line; a row with more or fewer cells than the header (except as Excel saves: it leaves out the last columns of a block of 16 rows when no row of the block fills them; and except when every row has the same number and a balance on every row, or a payment, shows that none is out of place); an amount in a column with no name; an amount split at its own comma, such as 1 and 500.00; a last amount without the two decimals all others have, where the file ends with no line break, so it may be cut off there; a payment above the header row; a header row that names a column twice; a balance row with more than one amount (its one amount is read from any cell); a file whose rows run from the newest day to the oldest; and a file that isn't saved as UTF-8 text, whose letters could be read wrong. A file whose cells are separated by semicolons or tabs is refused too, and told so. `test/broken-rows.test.ts` holds the examples.
- **What the import can't see.** *(my co-founder's, 31 December 2026)* A file cut off exactly at the end of a row, or inside its last amount when no other amount has decimals or the file has no other amount; one comma too many or too few in a last row that stands alone in Excel's block of 16; and a payment whose words are exactly one of the balance names above, which is read as a balance. Balances in the file show all of these.
- **Twin rows.** Two rows equal in date, description and amount are both kept. The later one gets the notice "Looks the same as line N".
- **Balances.** If a row has a balance, it must equal the balance before it plus money in, less money out. If opening and closing are given, opening plus in less out must equal closing.
- **Control totals** (count, money out, money in) are added up once, at import. Nothing later changes them.
- **Reference.** A label word (INV, INVOICE, BILL, REF, NO) followed by a token that holds a digit: `INV 2231` gives the reference `2231`.
- **Ids.** `L01`, `L02` and so on, by row. **Fingerprint:** file name, count, money out, money in.

## 6. Small helpers

- **Tokens.** Upper case; split on anything that is not a letter or a digit.
- **Name tokens.** Tokens without digit-only tokens and without the stop words THE, AND, OF, CO, INV, INVOICE, BILL, REF, NO, DR, CR.
- **Names agree** when both sides have name tokens, every token of the smaller set is in the larger, and a shared token has four or more letters. **Unknown** when one side has none. Otherwise they **differ**.
- **Reference key.** The runs of letters and the runs of digits, upper case, with leading label words dropped: `Invoice no. 2231` gives `[2231]`; `SR-271` gives `[SR, 271]`. Two references **agree** when both exist and the keys are equal, **differ** when both exist and the keys differ, and are **none** otherwise.
- **Site names.** Each site has names people use ("House 3", "Plot 14"). A name matches when its tokens appear as whole tokens in order, so `PLOT 14` is not found in `PLOT 140` or in `PLOT 1`. A phrase shaped PLOT, HOUSE or SITE followed by a number that matches no site is an **unknown site word**.

## 7. Readings

**A receipt reading** has: a title ("Invoice", "Cash memo"), the kind of paper, supplier, number, date, total, paid before, balance, a "paid in cash" mark, the number of the invoice it refunds, the site phrases written on it, and its items (text and amount). Each part is `clear`, `unsure`, `unreadable`, `absent` (not written) or `confirmed` (a reviewer checked it against the photo).

Kinds of paper: `goods` (an invoice, cash memo or priced delivery slip), `work` (a bill or sheet for labour or a specialist), `fee` (an official fee slip), `hire` (equipment hire), `money_back` (a credit note), `not_a_bill` (a quotation, a delivery note with no prices, a statement). A `not_a_bill` paper never backs a payment.

`checkReading` only ever lowers trust:
- a total that is not a whole number of the smallest unit, or a date that does not exist, becomes `unreadable`;
- when every item has an amount and the amounts do not add up to the total, items and total both become `unsure`;
- when total, paid before and balance are all readable and total less paid before is not the balance, all three become `unsure`.

**A part that is `unsure` or `unreadable` is invisible to every rule.** It can never be evidence and never fits a payment. The screen shows it as "could not read".

**Usable receipt:** kind, supplier, date and total are clear or confirmed, and the kind is not `not_a_bill`.

**Amount to pay:** the balance when it is clear or confirmed, else the total.

**The same paper twice:** two usable receipts whose names agree, numbers agree, dates are equal and totals are equal are one paper. The one with the later id is a second photo and counts for nothing on its own.

**Messages** come from a chat export: date, time, sender and text. A sender is mapped to a role once, in the builder's setup (owner, site supervisor, office, supplier, labour contractor, client, other). A message sent with a photo is that photo's **caption**.

**A message reading** has a kind (`fact`: something that happened; `plan`; `request`; `promise`; `noise`) and facts, each with a quote: an amount, a payee, a reference, a site, or what was bought. `checkMessageFacts` keeps a fact only when its quote is found letter for letter in the message. The value is then read from the quote by the desk's own code: an amount must be digits that parse (`3,540`; "85k" is not an amount) and a site must be one of the builder's site names.

## 8. The rule book

### 8.1 Bank-words rows (draft)

Matched on whole tokens, in order, as one phrase. The first row whose phrase is present and whose direction fits wins. A payee's name is never a row.

| Row | Phrase | Direction | What for | Site | Category | Kind of line |
| --- | --- | --- | --- | --- | --- | --- |
| BW1 | OFFICE RENT | out | Office rent | Office | 6020 | ordinary |
| BW2 | MOBILE BILL, or PHONE BILL | out | Phone bill | ask: whose phone | ask: whose phone | ordinary |
| BW3 | APPROVAL FEE, MAP FEE, INSPECTION FEE, or CONNECTION FEE | out | A permit or official fee | from the site rules | 5060 | ordinary |
| BW4 | DEPOSIT FROM CLIENT | in | A client's deposit | from the site rules | 2010 | ordinary |
| BW5 | CLIENT PAYMENT, or INSTALMENT | in | A client's payment | from the site rules | ask: was the work finished | client money |
| BW6 | ADVANCE TO | out | Money paid to a contractor before the work | from the site rules | 1210 | ordinary |
| BW7 | CREW CONTRACTOR, or LABOUR CONTRACTOR | out | Payment to a labour contractor's crew | from the site rules | 5030 | ordinary |
| BW8 | TRANSFER TO OWNER | out | ask | ask | ask | owner transfer |
| BW9 | CASH WITHDRAWAL, or ATM | out | ask | ask | ask | cash withdrawal |
| BW10 | REFUND | in | Money back from a supplier | the refund rule | the refund rule | refund |

### 8.2 The item table (draft)

An item's **name part** is its text before the first comma, colon or digit: "Steel bar 1/2 inch, 380 kg" gives "Steel bar". An item maps to a category when its name part **ends with** one of the phrases below (a final S is ignored, so "Bricks" is "Brick"), the paper is of the kind shown, and only one category matches. "Stainless steel sink", "Sand paper" and "Electrical cable" map to nothing, so they become questions.

| Category | Kind of paper | Phrases |
| --- | --- | --- |
| 5010 | goods | cement, steel bar, binding wire |
| 5020 | goods | brick, block, sand, gravel, crush |
| 5030 | work | crew labour |
| 5040 | work | wiring, electrical work, plumbing, plumbing work, tile fixing |
| 5050 | hire | mixer hire, scaffolding hire, shuttering hire |
| 5060 | fee | approval fee, map fee, inspection fee, connection fee |
| 6010 | goods | nail |
| 6020 | goods | stationery |

**Words that can be personal** (name part ends with fuel, diesel, petrol or transport): no category. The desk asks what it was for.

### 8.3 How a bank line finds its paper

Lines of kind cash withdrawal and owner transfer take no papers this way.

**A strong fit** between a usable receipt and a line: the direction fits (a `money_back` paper with money in; any other with money out); the amount to pay equals the bank amount exactly; the dates are at most 3 days apart; the receipt is not marked paid in cash; the names agree or the references agree; and neither the names nor the references differ.

Decided over the whole week at once, so the order of the files never matters:

1. Second photos are set apart first.
2. A line's **candidates** are its strong fits. If any candidate's reference agrees with the line's, only those stay.
3. The desk **links** a line and a receipt only when the receipt is the line's only candidate and the line is the only line with that receipt as a candidate.
4. A line with two or more candidates gets one question, **which paper**. Nothing is linked.
5. A receipt that is a candidate of two or more lines is linked to none of them.
6. **A near miss**, for a line with no candidate: a usable receipt that is no line's candidate, is not marked paid in cash, has the right direction, and is off in exactly one way: (a) the amount differs; (b) it is dated 4 to 31 days before the bank line; (c) the names differ or are unknown, and no reference agrees; (d) the references differ. When a line has exactly one near miss, and that receipt is a near miss of no other line, and the line still has an open field, the desk asks one yes or no question, **is this the paper**. Nothing is linked before "Yes".
7. **Backing cap.** The bank amounts linked to one paper can never add up to more than its total. An answer or a reviewer's link that would break the cap is rejected.
8. Every receipt ends in exactly one place: linked, a second photo, set aside, or "Receipts with no bank payment in this export" with the reason.

For every line with no linked paper, the desk also lists papers that look close ("Nearly the same, not linked"): the name agrees and the date is within 31 days, with each check that passed or failed in words. It never links them.

**Cash and a bill.** For a cash withdrawal: if exactly one usable receipt says an amount was paid before, equal to the withdrawal and dated within 3 days of it, and no other cash line fits that receipt, the desk asks: "Is this the same money?" On "Yes" the cash line is linked to that bill by the builder's word.

*(my co-founder's, 31 December 2026)* **What a person said about a paper holds.** When the builder says a paper is not for a payment, or our reviewer unlinks it, the desk never links those two again by itself: only a person can. When the builder says a paper is for a payment, it stays there for as long as the two still fit the way the desk asked about, whatever else comes to fit either of them later: the desk makes its own links last, and never with a paper that people's answers and links have used up. Only our reviewer's own link or unlink on the same payment outranks the builder's word. The reason the builder gave, such as a part payment, is said on that payment only. A paper that both of them put on one payment backs it once. **Unlink** takes a paper from the one payment on the screen, so another payment the same paper backs keeps it. A paper our reviewer linked by hand can still back a second payment, as far as its total goes (rule 7).

*(my co-founder's, 31 December 2026)* **A link by hand never takes a paper from another payment.** Where the total does not cover both, the link is refused and the reason names the payment the paper backs now, so our reviewer can unlink it there first. And when a bill fits two payments, the desk doesn't link the second one by itself once our reviewer has linked the first: that may be one bill paid twice.

*(my co-founder's, 31 December 2026)* **What "Nearly the same, not linked" lists.** Also a paper that backs another payment, while it has room for this one, with the line it backs; and a paper our reviewer unlinked from this payment, so that a mistake can be put right. On a cash line, "Link" is offered only for a bill the builder said the cash paid: nothing but their word ties a bill to cash.

### 8.4 How a message is tied

A message is tied to one line in one of two ways:

1. **Caption.** It is the caption of a photo whose receipt is linked to that line.
2. **Keys.** It states an amount or a reference (a payee may narrow it further). A line fits when it is within 3 days of the message and every key the message has fits: the amount is equal; the reference agrees with the line's own reference or with the number, or refunded number, of a paper linked to it; the payee's name agrees with the bank's words or a linked paper's supplier. Exactly one line must fit.

A message that fits two or more lines is tied to none and supports nothing. Every message ends tied or on the list "Messages we read and did not use".

Only a tied message of kind `fact` from the builder's side (owner, site supervisor, office) can support a field. Any other tied message is shown beside the payment and fills nothing.

### 8.5 When each field is filled, and when it is asked

**What for**

| Rule | Fires when | Value |
| --- | --- | --- |
| FOR-R | a linked paper has clear items | the first three item texts joined with "; ", then "+ N more" |
| FOR-M | a tied message that can support a field states what was bought | the quote |
| FOR-B | a bank-words row gives it | the row's words |
| FOR-A | the builder answered | the answer |
| FOR-V | a reviewer corrected it, with a basis | as given |

The desk takes FOR-R, else FOR-M, else FOR-B, and lists the rest as agreeing evidence.

**Site**

Each source says which sites it names: the bank's words; each linked paper's site phrases, when clear; each tied message that can support a field, through its site facts.

| Case | Result |
| --- | --- |
| Any source holds an unknown site word | question |
| No source names a site | question |
| Every source that names a site names the same single site | that site (SITE-B, SITE-R, SITE-M by source) |
| Every source that names sites names the same two or more, and one of them is a paper | Shared between sites (SITE-S). The desk does not split it |
| The same two or more sites, from messages or the bank's words only | question |
| Sources name different sites | question: the evidence disagrees, with every quote shown |

Office comes only from BW1 or an answer. Never enough for a site: the supplier, the category, another line, another week, a message that is not tied, a house's stage, or there being only one active house.

**Category**

| Rule | Fires when | Value |
| --- | --- | --- |
| CAT-I | a linked paper has a clear kind and clear items, and every item maps to the same category | that category |
| CAT-B | a bank-words row gives a category | that category |
| CAT-F | the refund rule | the purchase's category |
| CAT-A | the builder answered through a fixed choice | the choice's category |
| CAT-V | a reviewer corrected it, with a basis | as given |

No rule: question. One value: supported. CAT-I and CAT-B with different values: question. An item that can be personal: the desk asks what it was for.

**"None of these"** is a value: we know what the payment is and the builder's list has no place for it. It always carries a note for the accountant. It only ever comes from an answer or a reviewer, never from the desk alone.

**The refund rule.** A refund line with a linked `money_back` paper whose refunded number agrees with the number of a paper linked to a money-out line, dated on or before the refund: Site and Category follow that line (SITE-F, CAT-F), on every run. If that line's field is a question, the refund's field waits on the same question, so one answer fills both. Otherwise the desk asks which purchase it was for. A refund never follows a line by the supplier's name alone.

**Cash withdrawals and owner transfers** take nothing from papers or messages. Every field comes from their own question.

### 8.6 Which question a waiting field gets

One payment shows as one card. In this order:

1. A link question (which paper; is this the paper; is this the same money). While it is open, every open field of the line waits on it and nothing else is asked.
2. The line's own question: what was the cash for; what was the transfer to the owner for; was the client's work finished; which purchase was refunded.
3. The evidence disagrees.
4. What was this fuel for; whose phone is this.
5. What did this payment buy (it also settles Category when that is open).
6. Which site.
7. Which category (What for is known, Category is not).
8. A task for the reviewer, when an answer could not be mapped ("Something else", "Both", "Partly", "Several things").

Every question offers **"I am not sure"**, which fills nothing and keeps the line waiting. No choice is ever chosen in advance, ranked or marked as likely. Choices appear in a fixed order.

*(my co-founder's, 31 December 2026)* After "I am not sure" the builder's page goes on to the next question and doesn't ask that one again; our reviewer's page keeps it, after the open ones. When our reviewer turns a filled field back into a question, the reason shown is that our reviewer wants to hear it from the builder, since the desk did have something. When our reviewer reopens an answer to a line's own question (items 2 and 4), the same question is asked again, and never "What did this payment buy" for cash or a transfer to the owner. Money in that the builder called a loan, their own money, a move from another account or something else is not asked about as a client's payment any more.

*(my co-founder's, 31 December 2026)* "I am not sure" holds a question back only until our reviewer next asks about one of its fields, or reopens one: then the builder's page asks it again.

### 8.7 The questions and what each answer does (draft wherever a category is set)

| Question | Choices and results |
| --- | --- |
| **What did this payment buy** (money out) | Cement, steel or binding wire: 5010. Bricks, blocks, sand or gravel: 5020. A labour contractor's crew: 5030. A specialist (electrician, plumber, tile fixer): 5040. Hiring equipment: 5050. A permit or official fee: 5060. Small site items (nails, screws, string): 6010. Office costs: 6020. Money paid to a contractor before the work: 1210. Other building materials (tiles, paint, wood, fittings): None of these. A tool or equipment bought to keep: None of these. Something for me or my home: None of these, and Site is "Not a site cost". Something else (typed): What for is the typed words; Category goes to the reviewer |
| **What was this money** (money in) | A client paid before the work: 2010. A client paid for finished work: None of these. Money back from a supplier: asks which purchase. A loan: None of these. From my other account: None of these. I put my own money in: None of these. Something else (typed): to the reviewer |
| **Which site** | Each site. Office. Not a site cost. More than one site (Shared between sites) |
| **Which category** | Each of the ten. None of these |
| **Which paper** | Each paper that fits. None of these |
| **Is this the paper** (date, name or number differs) | Yes: linked by the builder's word, and the fields are then decided from the paper by the ordinary rules. No: not linked |
| **Is this the paper** (amount differs) | Yes, a part payment with more to pay. Yes, the price changed or there was a discount. Yes, this payment also paid for something else. Yes, an amount was held back. No. Each "Yes" links the paper, keeps both amounts in view and records the reason |
| **Is this the same money** (cash and a bill) | Yes: What for is "Cash paid on" that bill; Site and Category come from the bill by the ordinary rules. No: the desk asks what the cash was for |
| **What was the cash for** | Cash for use at a site: Category None of these ("It becomes a cost when papers show what it bought"), then asks which site. Paid a labour crew in cash: None of these ("A labour sheet or signed slip is needed"), then asks which site. For myself: Not a site cost, None of these. Not spent yet: Not a site cost, None of these. Several things: to the reviewer. Something else (typed): What for is the typed words; asks which site; Category to the reviewer |
| **What was the transfer to the owner for** | Money for myself: Not a site cost, None of these. It paid me back for business costs I paid myself: to the reviewer ("Needs the receipts for those costs"). It paid back money I lent the business: Not a site cost, None of these. Something else (typed): to the reviewer |
| **What was this fuel for** | A work vehicle or machine: 6010; the site is asked on the same card. My own car: Not a site cost, None of these. Both: to the reviewer ("The share is your accountant's to set") |
| **Whose phone is this** | The office phone or a work phone: Office, 6020. My own phone: Not a site cost, None of these. One phone for both: to the reviewer |
| **Was the client's work finished** | Yes, finished: None of these ("Your list has no category for money earned"). No, paid before the work: 2010. Partly: to the reviewer |
| **Which purchase was refunded** | A line: Site and Category follow it. An older purchase, not in this week: asks which site and which category |
| **The evidence disagrees** | Each value shown. For a site: also "More than one site" |

*(my co-founder's, 31 December 2026)* A "Yes" to **Is this the paper** is refused when the payment is more than the paper's total (8.3, rule 7). The reason says so, nothing is filled, and the paper stays listed as nearly the same.

### 8.8 How answers and a reviewer's actions are applied

Actions are numbered and replayed in order by one pure function. The same input and actions always give the same result and the same file.

- An action is rejected, and changes nothing, when it carries another week's fingerprint, names a question or choice that does not exist at that moment, breaks the backing cap, or is a correction with no basis. Rejected actions are listed.
- The same action twice equals once. The latest action on a field wins.
- An answer fills only the fields its question settles, shows as "the builder's answer" and keeps the answer as its evidence. If the desk's evidence says otherwise, the answer stays and the screen shows that they differ.
- *(my co-founder's, 31 December 2026)* **An answer counts in full.** When its row in 8.7 also names a field that was filled before, a value the desk found that says the same stays on its own evidence, and one that says something else gives way to the answer, or goes to the reviewer where the row says so. What the old value rested on is shown beside the answer, on the screen and in the spreadsheet's Evidence column. Before this, "Something for me or my home" could leave a payment Checked as steel for House 3. `test/answers.test.ts` tries every answer on every filled field of the sample week.
- *(my co-founder's, 31 December 2026)* **Reopen takes a whole answer back.** When our reviewer reopens a field that an answer filled, or asks the builder about it, the week is worked out again as if that answer had never been given. Everything it filled goes back together, to what the desk had or to an earlier answer, so "Something for me or my home" can never stay on Site after What for went back to steel. Two exceptions: when the question that is asked next covers only part of the answer (a category alone, or the site of a work phone), the rest of the answer stays; and a paper that an answer linked stays linked, because unlinking it is an action of its own. The answer that was taken back stays on the list, under "Taken back by our reviewer", and counts for nothing. "An older purchase", which fills nothing by itself, is taken back in the same way. **Undo**, beside the answer just saved, is another thing: it takes back that one answer, or nothing when something came after it, from this window or another.
- *(my co-founder's, 31 December 2026)* **A correction stands on what our reviewer named.** While that paper, message or bank line is set aside, the correction does not count: the field is as it was before it, and a notice says why. Once it is put back, the correction counts again.
- *(my co-founder's, 31 December 2026)* **"More than one site" names no site.** Where a linked paper names them, the desk shows the paper's names, with the paper's own words as evidence beside the answer or the correction.
- *(my co-founder's, 31 December 2026)* **"Looked at" ends when a field is reopened or asked about,** and does not come back by itself, even with the same answer: nobody has looked at that one yet. A payment with nothing filled is never "Looked at".
- *(my co-founder's, 31 December 2026)* **An old value is never pushed aside in silence.** When an answer sends a field to our reviewer and the desk or our reviewer had a value there, the task names the old value.
- **A reviewer may:** link one paper to more than one line, as long as the amounts stay within the paper's total (a link past the total is rejected); accept a line (it becomes "Looked at"; an acceptance holds only while the values it saw stay the same); correct a field with a basis; turn a filled field back into a question; undo their own mark; link or unlink a paper within the backing cap; set a piece of evidence aside or put it back; confirm or type a reading; enter an answer the builder gave by voice (shown as "entered by the reviewer").
- **A reviewer may not:** change, add, merge or delete a bank line; fill a field with no basis; accept a question; export while a hard check fails.

## 9. Checks

Run at the end of every build. The download is refused when a hard check fails.

| Id | Hard check |
| --- | --- |
| K1 | Every bank line of the import appears exactly once, in bank order |
| K2 | No bank fact (date, words, amount, direction) differs from the import |
| K3 | Money out and money in equal the import's control totals; opening plus in less out equals closing, when given |
| K4 | Every receipt is in exactly one place; the backing cap holds |
| K5 | Every supported field has a rule from the rule book, a reason, and evidence of a kind that rule allows; every quote is found in its source |
| K6 | Every waiting field points at exactly one open question that settles it; every open question settles a waiting field of a line that exists |
| K7 | Every category is one of the ten or None of these; every site is one of the builder's, Office, Not a site cost, or Shared |
| K8 | No part of a reading that is unsure or unreadable is evidence; no field's value came from a model |
| K9 | The money-by-site groups add up to money out; the money-in groups add up to money in; the groups by basis add up to money out |
| K10 | Checked if and only if all three fields are supported; Looked at only when every supported field was accepted |
| K11 | Every question named on tab 1 is on tab 2, and every payment named on tab 2 is on tab 1 |
| K12 | The spreadsheet file, opened and read back, has one row per bank line and the same two totals |

Soft (shown, never block): receipts with no bank payment, messages not used, twin rows, rejected actions, lines nobody has looked at.

Each hard check has a sabotage test: break one thing on a copy of a good result and the check must fail. *(my co-founder's, 31 December 2026)* K3 fails with K2 when an amount is changed, and K8 with K5 when a quote is false; K8 also fails when a value says it came from a model.

## 10. The spreadsheet

Dates are text like `2026-11-23`, so they sort. Amounts are numbers with two decimals. A waiting cell is never blank and never holds a value: it reads `Asked: Q3`.

**Tab 1, "Checked payments".** First, heading rows: the builder and the week; the bank file's name; "Bank export: N lines, money out X, money in Y"; "This sheet: N lines, money out X, money in Y"; the balance proof, or "This file has no balances, so we cannot tell if a line is missing from it"; "Checked N of N. Waiting M. Looked at by a person: P of N."; money out by basis (with a paper, with a message, the bank's words only, your answer only, nothing yet); "Version: after N answers and M reviewer actions"; and the limits: "Checked means a paper, a message, the bank's words or your own answer supports it. It does not mean the payment was right, approved or allowed for tax. Nothing here was posted to any books. Nobody was paid. It is not a tax filing and it is not signed off. Rules marked draft have not been checked by an accountant."

Then one row per bank line in bank order, then a totals row:

No. | Date | Bank description | Money out | Money in | Balance | Status | What for | What for rests on | Site | Site rests on | Category code | Category name | Category rests on | Paper | Paper total | Evidence | Why | Questions | Looked at | Notes for your accountant

"Rests on" is one of: Paper, Message, Bank's words, Your answer, Reviewer.

**Tab 2, "Questions to answer".** One row per question, open or answered, in bank order:

Question | Payment no. | Date | Bank description | Money out | Money in | About | Question | What we already have | Why we ask | Answers offered | Who answers | Answer | Entered by | Status

*(my co-founder's, 31 December 2026)* **A question keeps its number.** Questions are numbered in the bank's order when they are first asked. A question that comes up later gets the next free number, so a builder who answers "Q3: House 2" by message always means the same question. Status is Open, Not sure yet, Answered, or Taken back by our reviewer.

Then two short lists: "Receipts with no bank payment in this export" (with the reason) and "Messages we read and did not use".

**Measured twice.** The proof compares the import's control totals with totals taken from the spreadsheet's own rows, and again from the written file read back. A check that compares data with itself proves nothing.

## 11. Money by site

Built from the result only. Groups: each site, Shared between sites, Office, Not a site cost, and **Site not known yet** (every line whose Site is a question). Every unit of money out lands in exactly one group. Waiting money is never spread across houses and never left out. Money in is shown apart and never taken off a site.

*(my co-founder's, 31 December 2026)* Under the table the page says how much of the money rests on a paper, a message, the bank's words, or the builder's word alone, and who each open payment waits for, the builder or our reviewer. A payment whose filled fields all rest on an answer counts as the builder's word, also when a paper is linked to it: the paper then shows an amount, not what was decided.

The page says "Money paid from this bank account this week", never "the cost of House 3". It adds: "This follows payments, not deliveries. Cash paid on site and unpaid bills are not included. Do not use these figures to bill a client or to judge a house's profit."

## 12. The score

`expected` holds, for each of the 60 fields of the sample week, either a value with the kind of evidence it must rest on, or "ask". It was written from the papers before the matching code.

| Expected | The desk did | Box |
| --- | --- | --- |
| a value | the same value, resting on the expected kind of evidence | Filled, and right |
| a value | the same value, resting on something else | **Guessed** (right for the wrong reason) |
| a value | another value | **Wrong** |
| a value | asked | Asked more than needed (safe, but it costs the builder time) |
| ask | asked | Asked, and right to ask |
| ask | any value | **Guessed** |

Also shown: questions and taps needed to finish the week; papers linked right, linked wrong (must be 0) and rightly left unlinked; and, after a scripted set of answers, how many lines are Checked and equal to the expected final values. A test fails when Guessed or Wrong is above 0.

## 13. Things that are always true

1. Every bank line appears exactly once, with its date, words and amount unchanged.
2. Money out and money in equal the bank export, to the smallest unit.
3. A supported field has a rule, a reason and a quote that exists in its source.
4. A field with no evidence is a question, never a value.
5. A payee's name alone fills nothing.
6. No value ever comes from a model. A model only reads.
7. An unsure reading is never evidence and never fits a payment.
8. Evidence that disagrees makes a question, never a pick.
9. The desk links a paper only when the fit is the only one on both sides.
10. A paper is never used for more money than it shows.
11. Near misses and ties are asked, never linked by the desk.
12. "None of these" never comes from the desk alone, and never means "cannot tell".
13. "I am not sure" fills nothing.
14. A refund follows its purchase on every run. It is never copied and never income.
15. Waiting money is never spread across houses and never left out of a total.
16. Checked means all three fields are supported. Looked at means a person accepted them.
17. A reviewer cannot change a bank fact or fill a field with no basis.
18. The same input and actions give the same result and the same file, in any order.
19. Every draft rule is shown as a draft until an accountant confirms it.
20. A plan, a request or a promise in a message fills nothing.

## 14. The sample week

A made-up builder with three houses, Monday 23 to Sunday 29 November 2026. The twenty bank lines are the twenty golden lines of step 6, with dates added. Files are in `src/sample/`.

| Site | Names people use | This week |
| --- | --- | --- |
| House 1 | House 1, Plot 7 | Handed over. The final instalment arrives. Last bill: the plumber |
| House 2 | House 2, Plot 19 | Being finished: wiring, floor, tiles next |
| House 3 | House 3, Plot 14 | Starting: deposit, plan fee, steel, bricks, cement |

A house's stage is story for people. No rule may use it.

Opening balance 148,200.00. 17 lines out: 570,650.00. 3 lines in: 655,000.00. Closing balance 232,550.00.

**What each line is there to show** (the expected first run, written before the code):

| Row | Bank's words | First run | Why |
| --- | --- | --- | --- |
| 1 | DEPOSIT FROM CLIENT HOUSE 3 BOOKING | Checked | The bank's words say it all (draft rows) |
| 2 | IRONLINE STEEL TRADERS INV 2231 | Checked | An invoice with the site written on it; photographed twice |
| 3 | MUNICIPAL BUILDING APPROVAL FEE PLOT 14 | Checked | The bank's words only |
| 4 | CASH WITHDRAWAL ATM | Waiting | Cash. A bill says it got the same sum in cash: one yes or no question |
| 5 | SUNRISE CEMENT DEPOT | Checked | The invoice shows what; the caption sent with its photo shows where |
| 6 | REDCLAY BRICK KILN | Waiting | The slip's plot number is hidden by a dark mark |
| 7 | RIVERBED SAND AND GRAVEL | Waiting | Two slips fit one payment |
| 8 | CITY HARDWARE MART | Waiting | A shop's name is not enough. A look-alike slip is 90.00 off and marked cash |
| 9 | MIXMASTER EQUIPMENT HIRE | Waiting | The slip names one site; the caption says another |
| 10 | QUICKFUEL STATION | Waiting | Fuel can be personal |
| 11 | ADVANCE TO TILE FIXER HOUSE 2 | Checked | The bank's words only; a request in a message fills nothing |
| 12 | MOBILE BILL NOVEMBER | Waiting | Whose phone? |
| 13 | CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT | Waiting | Was the work finished? |
| 14 | BRIGHTWIRE ELECTRICAL SERVICES | Checked | The payment equals the bill's balance, not its total |
| 15 | CLEARFLOW PLUMBING WORKS | Checked | A bill dated three days before, the edge of the window |
| 16 | SKYFRAME SCAFFOLD RENTAL NOV | Waiting | The invoice is 25 days older than the payment |
| 17 | SUNRISE CEMENT DEPOT REFUND | Checked | A credit note against invoice 4417: it follows row 5 |
| 18 | TRANSFER CREW CONTRACTOR WEEK 48 | Checked | The labour sheet names two sites: Shared, not split |
| 19 | TRANSFER TO OWNER PERSONAL ACCOUNT | Waiting | Only the owner knows |
| 20 | OFFICE RENT DECEMBER | Checked | The bank's words only |

Expected first run: 10 checked, 10 waiting, 38 of 60 fields filled, 12 questions on 10 payments, 0 guessed. These numbers are a hand count. Every number shown on a screen or said in a pitch must come from the running code, never from this page.

**Traps the desk must not fall into** (one test each): link the 3,540.00 cash memo to the 3,450.00 payment; fill the hardware line from the shop's name; fill the cash line from the bill or from a request before "Yes"; finish the hidden digit; give the bricks a site from the caption or the house's stage; pick one of the two sand slips; take the mixer's site from the slip while the caption disagrees; let next week's plan touch this week's cement; link the old scaffolding invoice without a "Yes"; count the second photo as a second invoice; give the refund the purchase's invoice; use the bill for any line but its balance; treat House 3 and Plot 14 as two sites; fill the phone or the owner transfer because nothing says otherwise.

**An honest limit, also tested:** take the mixer's caption away and the desk fills the site from the slip, which the story says is wrong.

## 15. Left out of version 1

Receipts that add up to a payment; splitting an amount between sites; a payment on a supplier's running account; reading a visitor's own photos with AI on the public page; a link that carries questions to another phone; tax lines; cheques; bank charges; voice notes; a third spreadsheet tab.
