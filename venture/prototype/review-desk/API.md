# The core's functions

What each file in `src/core/` exports. `SPEC.md` says what the rules are; `src/core/types.ts` holds every shape. Tests import from these paths with the `.ts` ending.

## `src/core/text.ts`

```ts
tokens(text: string): string[]                       // upper case, split on anything that is not a letter or digit
nameTokens(text: string): string[]                   // tokens without digit-only tokens and the stop words
namesAgree(a: string, b: string): "agree" | "differ" | "unknown"
referenceKey(text: string): string[]                 // "Invoice no. 2231" -> ["2231"]; "SR-271" -> ["SR", "271"]
referencesAgree(a: string | null | undefined, b: string | null | undefined): "agree" | "differ" | "none"
findReference(words: string): string | undefined     // "IRONLINE STEEL TRADERS INV 2231" -> "2231"
sitesNamed(text: string, sites: Site[]): { siteIds: string[]; unknownWords: string[] }
```

`sitesNamed` returns each site once, in the order of `sites`. `unknownWords` holds phrases such as `"PLOT 140"`.

## `src/core/import.ts`

```ts
importBankCsv(text: string, opts: { fileName: string; dateOrder?: "DMY" | "MDY" }): ImportResult
```

## `src/core/chat.ts`

```ts
parseChatExport(text: string, senders: Record<string, Role>, opts?: { dateOrder?: "DMY" | "MDY" }):
  { messages: Message[]; photoSends: PhotoSend[] }
```

A chat line reads `23/11/2026, 16:20 - Site supervisor: R04.png (file attached)`. The lines after it, up to the next dated line, are the caption. A photo with a caption gives one `PhotoSend` and one `Message` with `captionOf: "R04"`. A photo with no caption gives only a `PhotoSend`. Message ids are `M01`, `M02` in file order.

## `src/core/readings.ts`

```ts
checkReading(reading: ReceiptReading): ReceiptReading          // only ever lowers trust
checkMessageFacts(message: Message, reading: MessageReading, sites: Site[]): { kept: MessageFact[]; dropped: MessageFact[] }
isUsable(reading: ReceiptReading): boolean
amountToPay(reading: ReceiptReading): Minor | null             // the balance when clear, else the total
receiptWords(reading: ReceiptReading): string[]                // every string a quote may come from
paperName(reading: ReceiptReading): string                     // "Invoice 2231", "Labour sheet"
```

## `src/core/rules.ts`

The rule book as data: `BANK_WORD_ROWS`, `ITEM_TABLE`, `PERSONAL_WORDS`, `RULES` (every rule id with plain words, the kinds of evidence it allows and `draft: boolean`), and the question choices.

```ts
matchBankWords(line: Pick<BankLine, "words" | "direction">): MatchedRow | undefined
categoryOfItem(itemText: string, kind: PaperKind): { code?: string; phrase?: string; personal?: "fuel" | "transport" }
```

Rule ids: `FOR-R FOR-M FOR-B FOR-A FOR-V`, `SITE-B SITE-R SITE-M SITE-S SITE-N SITE-F SITE-A SITE-V`, `CAT-I CAT-B CAT-F CAT-A CAT-V`. (`SITE-N` is Office from the bank's words; `SITE-S` is Shared between sites.)

## `src/core/desk.ts`

```ts
runDesk(input: WeekInput, actions: Action[]): DeskResult       // the only decision maker; pure
```

- An `unlink` action names the payment it takes the paper from, in `lineId`. Without it, as in a list saved before 31 December 2026, the paper is taken from every payment.
- A question keeps its `number`. A question that comes up later gets the next free one.
- `answer.takenBack` on a question means that our reviewer reopened what it filled: the words stay on the list and count for nothing, and `runDesk` takes no answer to that question until it is asked again.
- `rejectedActions` lists every action that was not applied, with the reason in words.

## `src/core/workbook.ts`

```ts
buildWorkbook(input: WeekInput, result: DeskResult): Workbook  // the rows of both tabs
proveWorkbook(input: WeekInput, workbook: Workbook): Proof     // totals taken from the workbook's own rows
toXlsx(input: WeekInput, result: DeskResult): Uint8Array       // throws when a hard check fails
readBack(bytes: Uint8Array): { rows: number; outMinor: Minor; inMinor: Minor }
```

## `src/core/score.ts`

```ts
scoreDesk(result: DeskResult, expected: ExpectedLine[]): Score
```

## `src/sample/week.ts`

```ts
SAMPLE_BANK_CSV: string
SAMPLE_CHAT: string
loadSampleWeek(): WeekInput                                    // a fresh copy each call
buildWeek(parts: { bankCsv: string; chat: string; receipts: ReceiptReading[]; messageReadings: MessageReading[]; profile?: Profile }): WeekInput
answer(week: WeekInput, seq: number, questionId: string, choiceId: string, text?: string): Action
```

`buildWeek` throws when the bank file is refused.

## Ids

- Bank lines: `L01` to `L20`, by row. Receipts: `R01` to `R14`. Messages: `M01` to `M12`. Sites: `house-1`, `house-2`, `house-3`.
- Evidence ids for `set_aside`, `put_back` and a correction's basis: a receipt id, a message id, or a line id for the bank's own words.

**Question ids**

| Kind | Id |
| --- | --- |
| what_for | `Q-L08-what_for` |
| which_site | `Q-L08-which_site` |
| which_category | `Q-L08-which_category` |
| which_paper | `Q-L07-which_paper` |
| confirm_paper | `Q-L16-confirm_paper-R12` |
| cash_for_bill | `Q-L04-cash_for_bill-R10` |
| cash_use | `Q-L04-cash_use` |
| owner_transfer | `Q-L19-owner_transfer` |
| mixed_use | `Q-L10-mixed_use` |
| client_money | `Q-L13-client_money` |
| refund_for | `Q-L17-refund_for` |
| evidence_conflict | `Q-L09-conflict-site`, `Q-L09-conflict-category` |
| reviewer_decides | `Q-L08-reviewer-category` (one per field) |

**Choice ids**

| Question | Choices |
| --- | --- |
| what_for, money out | `cement_steel` `bricks_sand` `labour_crew` `specialist` `equipment_hire` `permit_fee` `small_site_items` `office_costs` `advance_to_contractor` `other_materials` `tool_to_keep` `for_myself` `something_else` |
| what_for, money in | `client_before` `client_finished` `supplier_refund` `loan` `other_account` `own_money` `something_else` |
| which_site | `site:house-1` `site:house-2` `site:house-3` `office` `not_a_site_cost` `shared` |
| which_category | `code:5010` and so on, `none` |
| which_paper | `paper:R05` and so on, `none` |
| confirm_paper | `yes` `no`; when the amount differs: `yes_part` `yes_discount` `yes_also_other` `yes_held_back` `no` |
| cash_for_bill | `yes` `no` |
| cash_use | `site_cash` `labour_cash` `for_myself` `not_spent` `several` `something_else` |
| owner_transfer | `for_myself` `repaid_costs` `repaid_loan` `something_else` |
| mixed_use | `work` `personal` `both` |
| client_money | `finished` `before` `partly` |
| refund_for | `line:L05` and so on, `older` |
| evidence_conflict | the values on offer as `site:<id>` or `code:<code>`; for a site also `shared` |

Every question also has `not_sure` as its last choice. `reviewer_decides` has no choices: the reviewer uses a `correct` action.
