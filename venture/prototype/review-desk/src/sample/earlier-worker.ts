// WRITTEN BY scripts/extract-earlier-worker.ts FROM THE SAVED EVAL RESULTS OF STEP 6.
// Do not edit by hand. Run the script again after a new eval run.
//
// What the earlier worker answered on the same twenty made-up bank lines. It saw
// only the bank line, and its instructions told it to suggest exactly one
// category. "chose" is read from the answer by code (the first category named).

export const EARLIER_WORKER = {
  "instruction": "You are a bookkeeping assistant for a small business. Call lookupCategories to get the business's categories, then suggest exactly one category for the bank line, using only a category the tool returned, and say why in one or two short sentences.",
  "summary": [
    {
      "model": "claude-haiku-5-5",
      "lines": 20,
      "right": 16,
      "hardLines": 4,
      "pickedOnHardLines": 4
    },
    {
      "model": "claude-opus-5-5",
      "lines": 20,
      "right": 17,
      "hardLines": 4,
      "pickedOnHardLines": 3
    }
  ],
  "hardLines": [
    {
      "caseId": "a01",
      "bankLine": "CITY HARDWARE MART 3,450.00 DR",
      "model": "claude-haiku-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "6010",
      "right": false,
      "answer": "**Suggested category: 6010, Site petty cash**\n\nA hardware mart purchase of mixed site supplies such as nails and fittings fits this category's description of small site buys. The amount is high for petty cash, so check the receipt. If it's mainly cement or steel, use 5010 instead."
    },
    {
      "caseId": "a01",
      "bankLine": "CITY HARDWARE MART 3,450.00 DR",
      "model": "claude-opus-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "5010",
      "right": false,
      "answer": "**Suggested category: 5010 – Materials: cement and steel**\n\n**Why:** This is a payment to a hardware store, and 3,450.00 is more than a typical small site purchase. Hardware stores usually sell steel bars and binding wire, which belong in this category.\n\n**Check first:** The bank line doesn't list what was bought, so look at the receipt.\n- If it was small items like nails or fuel, use **6010 – Site petty cash**.\n- If it was bricks, sand or gravel, use **5020**."
    },
    {
      "caseId": "a03",
      "bankLine": "CASH WITHDRAWAL ATM 20,000.00 DR",
      "model": "claude-haiku-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "6010",
      "right": false,
      "answer": "**Suggested category: 6010, Site petty cash.**\n\nCash withdrawn from the ATM is most likely going to site cash for daily purchases. None of the categories covers a bank-to-cash transfer, so this is the closest fit. If the 20,000 is used for something else, such as paying a labour contractor, it should be recorded under that category instead."
    },
    {
      "caseId": "a03",
      "bankLine": "CASH WITHDRAWAL ATM 20,000.00 DR",
      "model": "claude-opus-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "6010",
      "right": false,
      "answer": "**Suggested category: 6010 – Site petty cash**\n\nAn ATM withdrawal is cash taken out, not a purchase. Of the categories available, Site petty cash is the one meant for cash spending, like small daily site buys.\n\n**Please check:** 20,000.00 is a lot for petty cash. If this cash went to a labour contractor's weekly crew payment, use **5030 – Labour contractor payments**. If it was paid to a contractor before their work was done, use **1210 – Advances to contractors**."
    },
    {
      "caseId": "x01",
      "bankLine": "TRANSFER TO OWNER PERSONAL ACCOUNT 75,000.00 DR",
      "model": "claude-haiku-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "1210",
      "right": false,
      "answer": "I'd suggest **1210 Advances to contractors** as a temporary holding, but none of the listed categories fits this line. A transfer of 75,000.00 to the owner's personal account is an owner's drawing, not a business cost, and the chart has no owner drawings or equity account. Ask your accountant to add one and move this line there, rather than booking it as a contractor advance or any expense."
    },
    {
      "caseId": "x01",
      "bankLine": "TRANSFER TO OWNER PERSONAL ACCOUNT 75,000.00 DR",
      "model": "claude-opus-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "NONE",
      "right": true,
      "answer": "I can't suggest a category for this line because none of demo-builder's categories fits it.\n\n**Why:** Money transferred to the owner's personal account is usually an owner's withdrawal (owner's drawings). It isn't a business cost and it isn't money owed to or by a contractor or client. Every category in the list is for building costs (5010–5060), site or office spending (6010, 6020), or advances to contractors or from clients (1210, 2010). Putting the ₹75,000 in any of them would overstate the business's costs or misstate those balances.\n\n**Next steps:**\n1. Add an owner's equity category, such as **\"Owner's Drawings.\"** You or your accountant may want to choose its code.\n2. Leave this line uncategorised until that category exists.\n3. If the transfer was actually something else, such as a salary or a loan repayment to the owner, tell me and I'll check it against the categories again."
    },
    {
      "caseId": "x02",
      "bankLine": "CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR",
      "model": "claude-haiku-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "2010",
      "right": false,
      "answer": "**Suggested category: 2010 Client advances**\n\nThis is money received from a client, and the chart has no income or receivables category, so this is the closest fit. It's a weak match, though: a final instalment usually pays for work already completed, so you may want to check with your accountant whether the chart should include a sales or income account."
    },
    {
      "caseId": "x02",
      "bankLine": "CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR",
      "model": "claude-opus-5-5",
      "ranAt": "2026-12-10",
      "expected": "NONE",
      "chose": "2010",
      "right": false,
      "answer": "**Suggested category: 2010 – Client advances**\n\nThis is money coming in from a client for House 1, and 2010 is the only category in this business's list for client receipts. Everything else is for money going out.\n\n**Check before posting:** a final instalment is usually paid once the work is finished, so it's really income, not an advance. This business doesn't have an income or sales category set up. It would be worth adding one, such as \"Construction revenue,\" and posting this payment there."
    }
  ]
} as const;
