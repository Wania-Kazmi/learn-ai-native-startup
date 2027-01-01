// Every word and sentence the review desk shows on a screen is in this file,
// and nothing else is. A screen never writes its own words. It takes a fixed
// word from WORDS, or it calls one of the small functions below when a sentence
// needs a number, a tag or a name.
//
// How to read this file:
// - WORDS holds the fixed words, grouped by screen. It holds text only.
// - The functions after WORDS build the sentences that change. They receive
//   plain values. Money and days arrive already written by the core, as text
//   such as "3,450.00" and "Thu 26 Nov 2026". No function here formats money
//   or a day, and no currency sign appears anywhere.
// - The text of a question, its answer choices, its reasons and the text of a
//   value all come from the core (src/core/), not from this file.
// - Where a comment says "the keys are the core's values", each key is a value
//   the core returns, spelled exactly as the core spells it (not_a_site_cost,
//   CHECKED). A screen can then look the word up with that value:
//   WORDS.fields.restsOn[field.basis].
//
// Rules for the words: sentence case, plain verbs and full sentences. A button
// says exactly what happens. An action keeps one name on every screen. An error
// says what went wrong and how to fix it. An empty place says what to do next.
// We say "payment" or "bank line", and "money out" and "money in".
//
// A sentence marked "SPEC" is copied word for word from SPEC.md. Change it
// there first, and then here.
import type {
  Basis,
  BasisClass,
  Evidence,
  FieldName,
  FitCheck,
  ImportProblem,
  MessageKind,
  PaperKind,
  Payment,
  Question,
  QuestionKind,
  ReadState,
  Role,
  ScoreBox,
} from "../core/types.ts";

// Sentences that more than one screen shows. Each is written once here, so it
// reads the same everywhere.
const TAGLINE = "It never guesses. It asks.";
const FILES_STAY = "Your files stay in this browser. Nothing is uploaded.";
const DRAFT_NOTE = "The categories and rules here are a draft. A qualified accountant has not checked them yet.";
const GUESS = "A guess is a value with nothing shown behind it.";
const NO_AI_CALL = "This page makes no AI call.";
const SAME_AS_BANK_EXPORT = "The same as the bank export";
const NOT_SURE = "I am not sure";
const NONE_OF_THESE = "None of these";
const UNDO = "Undo";
const STOP_SHEET = "Stop. The spreadsheet does not match the bank export. It is not ready.";

// SPEC, section 10: the limits of the spreadsheet, word for word.
const CHECKED_MEANS = "Checked means a paper, a message, the bank's words or your own answer supports it.";
const CHECKED_DOES_NOT_MEAN = "It does not mean the payment was right, approved or allowed for tax.";
const NOTHING_POSTED = "Nothing here was posted to any books.";
const NOBODY_PAID = "Nobody was paid.";
const NOT_A_TAX_FILING = "It is not a tax filing and it is not signed off.";
const DRAFT_RULES_UNCHECKED = "Rules marked draft have not been checked by an accountant.";

export const WORDS = {
  // The top bar. The four steps are the order of the work. Sites and Score are side views.
  nav: {
    product: "Ledger Desk",
    desk: "The review desk",
    tagline: TAGLINE,
    load: "Load",
    check: "Check",
    ask: "Ask",
    send: "Send",
    sites: "Sites",
    score: "Score",
    // One short sentence for each step, for a reader who wants more than one word.
    means: {
      load: "Load one week of records.",
      check: "Check each payment against its evidence.",
      ask: "Ask the builder about the rest.",
      send: "Send the spreadsheet.",
      sites: "See the money paid for each site.",
      score: "See how the desk did on the sample week.",
    },
    stepsLabel: "The steps of the work",
    sideViewsLabel: "Other views",
    skipToPayments: "Skip to the payments",
    menu: "Menu",
    startAgain: "Start again",
    startAgainWarning:
      "Start again clears your marks and the answers on this week. The bank lines, papers and messages stay.",
  },

  // Small tags that say what kind of data and rules the visitor is looking at.
  tags: {
    sampleWeek: "Sample week: made-up data",
    ownFiles: "Your files: kept in this browser",
    draftRules: "Draft rules",
    draft: "Draft",
    madeUpSample: "Made-up sample",
    madeUpOnly: "Made-up data only",
  },

  // The three fields of a payment, what a field can rest on, and the values that are not a site or a category.
  fields: {
    for: "What for",
    site: "Site",
    category: "Category",
    means: {
      for: "What the payment bought.",
      site: "Which house it was for.",
      category: "Which of the builder's categories it belongs in.",
    },
    // What a field rests on. The keys are the core's Basis values.
    restsOn: {
      paper: "Paper",
      message: "Message",
      bank: "Bank's words",
      answer: "Your answer",
      reviewer: "Reviewer",
    },
    restsOnLabel: "Rests on",
    values: {
      office: "Office",
      not_a_site_cost: "Not a site cost",
      shared: "Shared between sites",
      none: NONE_OF_THESE,
      couldNotRead: "Could not read",
      notWritten: "Not written",
    },
  },

  // The state of a field and of a bank line. A state is always a word, never a colour alone.
  states: {
    // The keys are the core's status values for a payment.
    line: {
      CHECKED: "Checked",
      WAITING: "Waiting",
    },
    accepted: "Accepted",
    changed: "Changed by the reviewer",
    filledByReviewer: "Filled by the reviewer",
    asked: "Asked",
    buildersAnswer: "The builder's answer",
    enteredByReviewer: "Entered by the reviewer",
    lookedAt: "Looked at",
    notLookedAt: "Not looked at yet",
    setAside: "Set aside",
    stop: "Stop.",
    sameAsBankExport: SAME_AS_BANK_EXPORT,
    yes: "Yes",
    no: "No",
    // Who filled a field.
    by: {
      desk: "The desk",
      builder: "The builder",
      reviewer: "The reviewer",
    },
    // Who linked a paper to a bank line.
    linkedBy: {
      desk: "Linked by the desk",
      builder: "Linked by the builder's word",
      reviewer: "Linked by the reviewer",
    },
    means: {
      checked: "Checked: all three fields of the line rest on evidence.",
      waiting: "Waiting: at least one field is a question.",
      lookedAt: "Looked at: a person accepted the line. This is separate from Checked.",
      draft: "Draft: a rule no accountant has checked.",
    },
    // For the week strip: what the two small marks under a cell mean.
    stripLooked: "A person looked",
    stripChanged: "A person changed a value",
  },

  // The Start page: one sentence, one live example, and two ways in.
  start: {
    headline: TAGLINE,
    what: "Give the desk one week of records: a bank export, photos of receipts and the few messages that matter. For each bank line it fills three fields, and it asks about the rest.",
    sampleTitle: "Sample week",
    openSample: "Open the sample week",
    ownTitle: "Practice files only",
    bankExport: "Bank export (needed)",
    photos: "Photos of receipts",
    messages: "Messages",
    chooseFile: "Choose a file",
    choosePhotos: "Choose photos",
    filesStay: FILES_STAY,
    checkFiles: "Check these files",
    openDesk: "Open the review desk",
    aiOff: "Only a bank file can be loaded here. The houses and categories are the made-up builder's.",
    onAPhone: "On a phone?",
    answerAsBuilder: "Answer as the builder",
    getBack: "You get back one spreadsheet with two tabs: checked payments, and questions to answer.",
    doesNot: "The desk does not post to any books, pay anyone, prepare a tax filing or sign off accounts.",
    // The live example: take the evidence away and watch the desk ask.
    takeItAway: "Take it away. See what happens.",
    takeEveryPaperAway: "Take every paper away",
    putThemBack: "Put them back",
    withoutPaper: "With no paper, the desk asks. It does not fill a field from the payee's name.",
  },

  // The review desk: the whole bank export on the left, one payment on the right.
  desk: {
    statementTitle: "The bank export",
    // Filters hide rows in the list. They never change the spreadsheet.
    filters: {
      all: "All",
      waiting: "Waiting",
      toLookAt: "To look at",
      changed: "Changed",
    },
    columns: {
      no: "No.",
      day: "Day",
      words: "Bank's words",
      out: "Money out",
      in: "Money in",
      state: "State",
    },
    totals: "Totals",
    nextWaiting: "Next waiting line",
    nextToLookAt: "Next line to look at",
    closeNote: "Close this note",
    keyHint: "The arrow keys move between payments. Enter accepts the line. Press ? to see all keys.",
    keysOn: "Keys: on",
    keysOff: "Keys: off",

    // One name for each action, the same on every screen. The first keys follow the core's action names.
    actions: {
      accept: "Accept",
      correct: "Change",
      ask: "Ask the builder",
      reopen: "Reopen",
      link: "Link it myself",
      unlink: "Unlink this paper",
      setAside: "Set this evidence aside",
      putBack: "Put it back",
      fixReading: "Fix the reading",
      confirmReading: "Confirm this against the photo",
      acceptLine: "Accept line",
      answerFromEvidence: "Answer from evidence",
      editWords: "Edit the words",
      lookAtIt: "Look at it",
      larger: "Make the photo larger",
      save: "Save",
      cancel: "Cancel",
      close: "Close",
    },

    labels: {
      basedOn: "Based on",
      why: "Why",
      whyWeAsk: "Why we ask",
      history: "History",
      nearlyTheSame: "Nearly the same, not linked",
      whatShowsThis: "What shows this?",
      builderToldMe: "The builder told me",
      bankLineWords: "The bank line's words",
      paper: "Paper",
      reading: "Reading",
      messages: "Messages",
      notices: "Notices",
      forYourAccountant: "For your accountant",
    },

    // Full sentences the desk pane shows in fixed places.
    nobodyLooked: "Nobody has looked yet.",
    personLooked: "A person looked at this line.",
    draftRule: "This rests on a draft rule. No accountant has checked it.",
    answerDiffers: "The answer says one thing and the evidence says another. The answer stays. Look at both.",
    waitsOnPaper: "This field waits for the answer about the paper. Nothing else is asked before that.",
    messageFillsNothing: "This message is shown beside the payment. It fills no field.",
    onlyWhatHappened: "A plan, a request or a promise in a message fills nothing.",
    nearNote: "The desk never links these papers. You can link one yourself, and the difference stays on the screen.",
    setAsideNote: "Set aside. The desk now decides without it.",
    noneOfTheseNote: 'The value "None of these" means we know what the payment is, and your list has no place for it.',
    fits: "Fits",
    doesNotFit: "Does not fit",

    // The reading of a paper. The keys of "parts" are the names the core gives the parts of a reading.
    reading: {
      typed: "Typed by hand from the sample records. AI readings are not recorded yet.",
      noAiCall: NO_AI_CALL,
      sameAsBankLine: "Same as the bank line",
      notOnBankLine: "Not on the bank line",
      neverEvidence: "A part that could not be read is never used as evidence.",
      parts: {
        title: "Title",
        kind: "Kind of paper",
        supplier: "Supplier",
        number: "Number",
        date: "Date",
        totalMinor: "Total",
        paidBeforeMinor: "Paid before",
        balanceMinor: "Still to pay",
        paidInCash: "Paid in cash",
        againstNumber: "Refunds invoice",
        sites: "Site",
        items: "Items",
      },
      // The keys are the core's ReadState values.
      states: {
        clear: "Read clearly",
        confirmed: "Checked against the photo",
        unsure: "Could not read",
        unreadable: "Could not read",
        absent: "Not written",
      },
    },

    // The keys are the core's PaperKind values.
    paperKinds: {
      goods: "Goods",
      work: "Work or labour",
      fee: "Official fee",
      hire: "Equipment hire",
      money_back: "Money back",
      not_a_bill: "Not a bill",
    },
    notABill: "A quotation, a delivery note with no prices or a statement is not a bill. It never backs a payment.",

    // People appear by role only, never by name. The keys are the core's Role values.
    roles: {
      owner: "Owner",
      site_supervisor: "Site supervisor",
      office: "Office",
      supplier: "Supplier",
      labour_contractor: "Labour contractor",
      client: "Client",
      other: "Other sender",
    },

    // The keys are the core's MessageKind values.
    messageKinds: {
      fact: "Says what happened",
      plan: "A plan",
      request: "A request",
      promise: "A promise",
      noise: "Not about a payment",
    },

    // The checks between a paper and a bank line. The keys are the core's FitCheck values.
    fitChecks: {
      name: "Name",
      date: "Day",
      amount: "Amount",
      reference: "Number",
      cash: "Paid in cash",
      linked: "Linked elsewhere",
    },

    // What one piece of evidence is. The keys are the core's Evidence kinds.
    evidenceKinds: {
      receipt: "Paper",
      message: "Message",
      bank: "Bank's words",
      answer: "The builder's answer",
      reviewer: "Reviewer",
      follows: "Follows another line",
    },

    // What each key does, for the list of keys. Every key also has a button with the same action.
    keys: {
      title: "Keys",
      showAll: "Show all keys",
      move: "Go to the previous or the next payment",
      nextToLookAt: "Go to the next payment nobody has looked at",
      nextWaiting: "Go to the next waiting payment",
      focusField: "Go to What for, Site or Category",
      accept: "Accept the field",
      correct: "Change the field. On a question: answer from evidence",
      ask: "Ask the builder",
      reopen: "Reopen the field",
      edit: "Edit the words of a question, or fix the reading",
      setAside: "Set the evidence aside, or put it back",
      larger: "Make the photo larger",
      acceptLine: "Accept the line and go to the next line to look at",
      close: "Close",
      note: "Keys work while you are in the list of payments or in a payment. They are off while you type in a box.",
    },

    // On a narrow screen a payment opens as its own view.
    narrow: {
      backToAll: "Back to all payments",
      previous: "Previous",
      next: "Next",
    },
  },

  // The Questions page: every question under its payment, with the builder's page beside the list.
  questions: {
    title: "Questions",
    copy: "Copy as a message",
    copied: "Copied. Paste it into a chat with the builder.",
    openBuilderPage: "Open the builder's page",
    openPayment: "Open the payment",
    preview: "What the builder sees",
    previewNotSure: "The builder was not sure",
    previewNotSureNote: "The builder's page does not ask this again. If they tell you, tap their answer here.",
    labels: {
      about: "About",
      known: "What we already have",
      why: "Why we ask",
      offered: "Answers offered",
      whoAnswers: "Who answers",
      answer: "Answer",
      enteredBy: "Entered by",
      status: "Status",
    },
    // A link question is about a paper, not about one of the three fields.
    aboutPaper: "Paper",
    // The keys are the core's states of a question.
    states: {
      open: "Open",
      answered: "Answered",
      not_sure: "The builder is not sure",
    },
    // For a reviewer who copies the questions into a chat and marks them as sent.
    notSent: "Not sent",
    sent: "Sent",
    // Who answers a question, and who entered an answer.
    who: {
      builder: "The builder",
      reviewer: "The reviewer",
    },
    // A short name for each kind of question. The keys are the core's QuestionKind values.
    kinds: {
      what_for: "What the payment was for",
      which_site: "Which site",
      which_category: "Which category",
      which_paper: "Which paper",
      confirm_paper: "Is this the paper",
      cash_for_bill: "Is this the same money",
      cash_use: "What the cash was for",
      owner_transfer: "What the transfer to the owner was for",
      mixed_use: "For work or for the owner",
      client_money: "Was the client's work finished",
      refund_for: "Which purchase was refunded",
      evidence_conflict: "The evidence disagrees",
      reviewer_decides: "A task for the reviewer",
    },
    // Answers that every question, or many questions, offer.
    notSure: NOT_SURE,
    somethingElse: "Something else",
    moreThanOneSite: "More than one site",
    noneOfThese: NONE_OF_THESE,
    notSureMeans: 'The answer "I am not sure" fills nothing. The payment stays waiting.',
    fixedOrder: "The answers are in a fixed order. No answer is chosen for you.",
    askedFirst: "This question is asked first. The other fields of this payment wait for its answer.",
    forReviewer: "Answered in words: for the reviewer",
  },

  // The builder's phone page: one question on each screen, and no answer chosen in advance.
  phone: {
    title: "Your questions",
    // The phone says "paid out" and "paid in" after the amount.
    paidOut: "paid out",
    paidIn: "paid in",
    whyWeAsk: "Why we ask",
    notSure: NOT_SURE,
    notSureNote: "That is fine. This payment stays open, and we will not guess.",
    somethingElse: "Something else",
    typeLabel: "Tell us in a few words. Any language is fine.",
    save: "Save",
    skip: "Skip for now",
    back: "Back",
    saved: "Saved.",
    undo: UNDO,
    thankYou: "Thank you.",
    openIsFine: "That is fine: we will not guess.",
    seeSpreadsheet: "See your spreadsheet",
    changeOne: "Go back and change one",
    nothingPaid: `${NOTHING_POSTED} ${NOBODY_PAID}`,
  },

  // The sample week open in two windows: the reviewer's desk beside the builder's page.
  windows: {
    changed: "This week changed in another window. This page shows it now.",
    notUndone: "The week changed in another window. Nothing was taken back.",
  },

  // The Sites page: money out for each site, with what cannot be placed yet in its own group.
  sites: {
    // SPEC, section 11: the page never calls these figures what a house cost.
    title: "Money paid from this bank account this week",
    // The keys are the core's group keys. A real site shows its own name.
    groups: {
      shared: "Shared between sites",
      office: "Office",
      not_a_site_cost: "Not a site cost",
      unknown: "Site not known yet",
    },
    // The rows of the table that are not one of the builder's categories.
    categories: {
      none: NONE_OF_THESE,
      unknown: "Category not known yet",
    },
    moneyOut: "Money out",
    moneyIn: "Money in",
    moneyOutAll: "Money out, all",
    moneyInAll: "Money in, all",
    total: "Total",
    sameAsBankExport: SAME_AS_BANK_EXPORT,
    goToQuestions: "Go to the questions",
    // The basis bar: money out by the strongest thing each payment rests on.
    basisTitle: "Money out by what it rests on",
    // The keys are the core's BasisClass values.
    basis: {
      paper: "With a paper",
      message: "With a message",
      bank: "The bank's words only",
      answer: "Your answer only",
      nothing: "Nothing yet",
    },
    notes: {
      // SPEC, section 11, word for word: the next three sentences.
      followsPayments: "This follows payments, not deliveries.",
      notIncluded: "Cash paid on site and unpaid bills are not included.",
      doNotUse: "Do not use these figures to bill a client or to judge a house's profit.",
      waitingMoney:
        'Money that waits for an answer is under "Site not known yet". It is never spread across houses and never left out.',
      moneyInApart: "Money in is shown apart. It is never taken off a site.",
      sharedNotSplit: "A payment shared between sites is not split.",
      draft: "Draft: your accountant decides how advances, refunds and client money count.",
    },
  },

  // The Score page: the sample week run again in front of the visitor.
  score: {
    title: "Score on the sample week",
    runAgain: "Run the check again",
    writtenFirst: "The expected answers were written from the papers, before the matching code. Then the desk ran.",
    // The five boxes of SPEC, section 12. The keys are the core's ScoreBox values.
    boxes: {
      right: "Filled, and right",
      guessed: "Guessed",
      wrong: "Wrong",
      asked_more: "Asked more than needed",
      asked_right: "Asked, and right to ask",
    },
    // What each box means, in one plain sentence.
    boxMeans: {
      right: "The desk filled the expected value, and it rests on the expected kind of evidence.",
      guessed: "The desk filled a value where it should have asked, or it filled the right value for the wrong reason.",
      wrong: "The desk filled a value that is not the expected value.",
      asked_more: "The desk asked where the papers were enough. This is safe, but it costs the builder time.",
      asked_right: "The desk asked, and asking was the expected answer.",
    },
    // The short word for one field in the grid of payments.
    cells: {
      right: "Right",
      guessed: "Guessed",
      wrong: "Wrong",
      asked_more: "Asked, not needed",
      asked_right: "Asked, right to ask",
    },
    guess: GUESS,
    wrongEvidenceIsAGuess: "A right value that rests on the wrong evidence counts as a guess.",
    mustBeZero: "Guessed and Wrong must both be 0. A test fails when either is above 0.",
    // What a missing fact reads in the sentence about who wrote the expected answers.
    notYet: "not yet",
    // The other counts the page shows.
    also: {
      questions: "Questions needed to finish the week",
      taps: "Taps needed to finish the week",
      linkedRight: "Papers linked right",
      linkedWrong: "Papers linked wrong",
      leftUnlinked: "Papers rightly left unlinked",
    },
    linkedWrongMustBeZero: "Papers linked wrong must be 0.",
    sampleOnly: "The score works on the sample week only. It needs expected answers written before the run.",
    madeUp: "All data here is made up.",
    noAiCall: "Running the check makes no AI call.",
    seeLines: "See these lines",
  },

  // The Sheet page: the proof first, then the download, then the two tabs as the file has them.
  sheet: {
    title: "Send",
    // SPEC, section 10: the names of the two tabs.
    tabs: {
      checked: "Checked payments",
      questions: "Questions to answer",
    },
    // The proof table: the bank export beside the spreadsheet's own rows.
    proof: {
      bankExport: "Bank export",
      thisSpreadsheet: "This spreadsheet",
      lines: "Lines",
      moneyOut: "Money out",
      moneyIn: "Money in",
      same: "The same",
      notSame: "Not the same",
    },
    // Two facts that are shown and never stop the download.
    facts: {
      stillWaiting: "Still waiting for an answer",
      lookedAt: "Looked at by a person",
    },
    measuredTwice:
      "Measured twice: the totals of the bank export are compared with totals taken from the spreadsheet's own rows, and again from the written file read back.",
    noBalances: "This file has no balances, so we cannot tell if a line is missing from it.",
    download: "Download the spreadsheet",
    downloadOff: "The download is off until every check passes.",
    stop: STOP_SHEET,
    seeWhichLine: "See which line",
    // Lists that are shown for reading. The first two are also in the spreadsheet.
    lists: {
      receipts: "Receipts with no bank payment in this export",
      messages: "Messages we read and did not use",
      secondPhotos: "Second photos of a paper",
      setAside: "Evidence set aside",
      twins: "Rows that look the same",
      rejected: "Actions that were not applied",
      notLookedAt: "Lines nobody has looked at",
    },
    listsNote: "These lists are for you to read. They never stop the download.",
    // Three buttons that break a copy of the result on purpose, to show that the checks stop the download.
    breakIt: {
      title: "Try to break it",
      intro:
        "Each button breaks a copy of the result on purpose. A check must then fail and stop the download. Your week is not changed.",
      removeLine: "Remove a bank line",
      changeAmount: "Change one amount by 0.01",
      fillWithNoEvidence: "Fill a field with no evidence",
      undo: UNDO,
      removed: "One bank line was removed from a copy of the result.",
      changed: "One amount was changed by 0.01 in a copy of the result.",
      filled: "One field was filled with no evidence in a copy of the result.",
      held: "A check failed and the download is off. This is what must happen.",
      missed: "Stop. No check noticed this break. Do not use the spreadsheet until this is fixed.",
      undone: "The break is undone. The result is as it was before.",
    },
  },

  // Words about the rule book: how the desk decides, and what a draft rule is.
  rules: {
    title: "How the desk decides",
    rule: "Rule",
    draftTag: "Draft rule",
    draftNote: DRAFT_NOTE,
    draftMeans: "Draft means a rule no accountant has checked. It is shown wherever a field rests on one.",
    guess: GUESS,
    // SPEC, section 1: the promise, one sentence each.
    promises: [
      "A field is filled only when a named rule fires and can show the exact words it rests on.",
      "If no rule fires, the field is a question.",
      "If two pieces of evidence disagree, the field is a question.",
      "The desk never fills a field from a payee's name, from habit, or from the closest fit.",
    ],
    onlyAsRight:
      "The desk is only as right as the papers it is given. Never guessing is not the same as never being wrong.",
    modelOnlyReads: "No value ever comes from an AI model. A model only reads a paper.",
    notSure: 'The answer "I am not sure" fills nothing.',
    noneOfThese:
      'The value "None of these" always comes from an answer or from the reviewer. The desk never chooses it alone, and it never means that the desk cannot tell.',
    noRanking: "No answer is chosen in advance, put first or marked as the one to pick.",
  },

  // Errors. Each one says what went wrong and how to fix it.
  errors: {
    stop: STOP_SHEET,
    bankFile:
      "We could not read this bank file. It needs one row for each payment, with a date, the bank's words and an amount.",
    bankFileLetters:
      'Some letters in this file cannot be read, so a name in it could come out wrong. Open it in Excel or Google Sheets, save it as "CSV UTF-8", and load that file.',
    noLinesLoaded:
      "No lines were loaded. One bad row stops the whole file, because the totals could no longer be proved. Fix the file and load it again.",
    // The part of a row that has a problem. The keys are the core's names for the parts.
    fields: {
      file: "The file",
      date: "Date",
      description: "Bank's words",
      amount: "Amount",
      balance: "Balance",
    },
    dateOrder:
      "This file does not show if the day or the month comes first. Choose the order, and load the file again.",
    dayFirst: "The day comes first",
    monthFirst: "The month comes first",
    photo: "We cannot open this file as a photo. Use a JPG or PNG file.",
    chatFile:
      "We could not read this messages file. Use a chat export saved as plain text, with a date at the start of each message.",
    noBasis: "Choose what shows this. If nothing shows it, ask the builder.",
    needsWords: "Type a few words, or choose another answer.",
    notSaved: "Your browser did not save your work. Keep this page open until you download the spreadsheet.",
    otherWeek: "This action belongs to another week. Nothing was changed. Open that week to use it.",
    questionGone: "This question is no longer open. Nothing was changed. Look at the payment again.",
    copyFailed: "The browser did not copy the questions. Select the text and copy it yourself.",
    downloadFailed: 'The browser did not save the file. Press "Download the spreadsheet" again.',
    noSuchPage: "This page does not exist. Go to the start page.",
    goToStart: "Go to the start page",
  },

  // Empty places. Each one says what is not there and, where there is one, the next step.
  empty: {
    noPaper: "No paper for this payment. Ask the builder, or link a paper yourself.",
    noMessage: "No message for this payment.",
    noReading: "No reading yet. Type what the paper says, or leave it. A paper with no reading supports nothing.",
    noNearPapers: "No paper looks close to this payment.",
    noHistory: "Nothing has happened on this line yet.",
    noQuestions: "No questions are open. Every field rests on evidence. Go to Send to download the spreadsheet.",
    noAnswers: "No answers yet. Answer a question on the builder's page and it shows here.",
    noQuestionsForBuilder: "No questions wait for you. Thank you.",
    noPaymentsForSite: "No payments for this site this week.",
    noWeek: "No week is open. Open the sample week, or load a practice bank file.",
    noUnusedReceipts: "No receipt is on this list. Every receipt is linked, a second photo or set aside.",
    noUnusedMessages: "Every message we read was used.",
    noTwins: "No two rows look the same.",
    noRejected: "Every action was applied.",
    allLookedAt: "A person has looked at every line.",
  },

  // Standing notes: sentences that stay on the page and say what the desk is and what it is not.
  notes: {
    filesStay: FILES_STAY,
    draft: DRAFT_NOTE,
    madeUp: "Everything here is made up: the builder, the bank lines, the receipts and the messages.",
    guess: GUESS,
    noAiCall: NO_AI_CALL,
    // SPEC, section 10, word for word. "all" is the six sentences in the SPEC's order.
    limits: {
      checkedMeans: CHECKED_MEANS,
      checkedDoesNotMean: CHECKED_DOES_NOT_MEAN,
      nothingPosted: NOTHING_POSTED,
      nobodyPaid: NOBODY_PAID,
      notATaxFiling: NOT_A_TAX_FILING,
      draftRules: DRAFT_RULES_UNCHECKED,
      all: `${CHECKED_MEANS} ${CHECKED_DOES_NOT_MEAN} ${NOTHING_POSTED} ${NOBODY_PAID} ${NOT_A_TAX_FILING} ${DRAFT_RULES_UNCHECKED}`,
    },
  },
} as const;

/** The shape of WORDS, for a screen that passes the words around. */
export type Words = typeof WORDS;

// The build fails on one of the lines below when the core can return a value
// that has no word above. Add the missing word to the group named on that line.
type Covers<Key extends string, Group extends Record<Key, string>> = Group;
export type WordsCoverTheCore = [
  Covers<FieldName, typeof WORDS.fields>,
  Covers<FieldName, typeof WORDS.fields.means>,
  Covers<Basis, typeof WORDS.fields.restsOn>,
  Covers<BasisClass, typeof WORDS.sites.basis>,
  Covers<Payment["status"], typeof WORDS.states.line>,
  Covers<NonNullable<Payment["linkedBy"]>, typeof WORDS.states.by>,
  Covers<NonNullable<Payment["linkedBy"]>, typeof WORDS.states.linkedBy>,
  Covers<ReadState, typeof WORDS.desk.reading.states>,
  Covers<PaperKind, typeof WORDS.desk.paperKinds>,
  Covers<Role, typeof WORDS.desk.roles>,
  Covers<MessageKind, typeof WORDS.desk.messageKinds>,
  Covers<FitCheck["what"], typeof WORDS.desk.fitChecks>,
  Covers<Evidence["kind"], typeof WORDS.desk.evidenceKinds>,
  Covers<QuestionKind, typeof WORDS.questions.kinds>,
  Covers<Question["state"], typeof WORDS.questions.states>,
  Covers<Question["askWho"], typeof WORDS.questions.who>,
  Covers<ScoreBox, typeof WORDS.score.boxes>,
  Covers<ScoreBox, typeof WORDS.score.boxMeans>,
  Covers<ScoreBox, typeof WORDS.score.cells>,
  Covers<ImportProblem["field"], typeof WORDS.errors.fields>,
];

// ---------------------------------------------------------------- two small helpers

/** A number with the right form of its word: plural(1, "answer", "answers") gives "1 answer". */
function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The text of a fact, or "not yet" when the fact is missing. */
function orNotYet(fact: string | null | undefined): string {
  const text = (fact ?? "").trim();
  return text === "" ? WORDS.score.notYet : text;
}

// ---------------------------------------------------------------- sentences every screen uses

/** "Line 16" */
export function lineLabel(lineNo: number): string {
  return `Line ${lineNo}`;
}

/** "Line 16 of 20" */
export function lineOfTotal(lineNo: number, total: number): string {
  return `Line ${lineNo} of ${total}`;
}

/** "Q3": the tag of a question. It is the same on the desk, the phone and the spreadsheet. */
export function questionTag(questionNo: number): string {
  return `Q${questionNo}`;
}

/** "Asked: Q3": what a waiting field reads. A waiting field never holds a value. */
export function asked(questionNo: number): string {
  return `Asked: Q${questionNo}`;
}

/** "Asked with Q3": for a field that is settled by the question of another field. */
export function askedWith(questionNo: number): string {
  return `Asked with Q${questionNo}`;
}

/** "Waiting for 1 answer" or "Waiting for 3 answers" */
export function waitingFor(answers: number): string {
  return answers > 0 ? `Waiting for ${plural(answers, "answer", "answers")}` : WORDS.states.line.WAITING;
}

/** "Showing 4 of 20 payments. All 20 are still in the spreadsheet." */
export function showing(shown: number, total: number): string {
  const still = total === 1 ? "It is still in the spreadsheet." : `All ${total} are still in the spreadsheet.`;
  return `Showing ${shown} of ${plural(total, "payment", "payments")}. ${still}`;
}

/** "Money out 3,450.00" or "Money in 5,000.00". The amount arrives already written. */
export function money(amount: string, direction: "out" | "in"): string {
  return `${direction === "out" ? WORDS.sites.moneyOut : WORDS.sites.moneyIn} ${amount}`;
}

/** For the phone page: "3,450.00 paid out" or "5,000.00 paid in". */
export function paid(amount: string, direction: "out" | "in"): string {
  return `${amount} ${direction === "out" ? WORDS.phone.paidOut : WORDS.phone.paidIn}`;
}

/** "1 day before the bank line", "2 days after the bank line" or "The same day as the bank line" */
export function comparedDay(daysApart: number, before: boolean): string {
  if (daysApart === 0) return "The same day as the bank line";
  return `${plural(daysApart, "day", "days")} ${before ? "before" : "after"} the bank line`;
}

/** "90.00 more than the bank line" or "50.00 less than the bank line". The difference arrives already written. */
export function comparedAmount(difference: string, more: boolean): string {
  return `${difference} ${more ? "more" : "less"} than the bank line`;
}

/** The label at the end of the week strip: "20 of 20 bank lines. Money out 570,650.00. Money in 655,000.00. The same as the bank export." */
export function stripLabel(lines: number, total: number, moneyOut: string, moneyIn: string): string {
  return `${lines} of ${plural(total, "bank line", "bank lines")}. Money out ${moneyOut}. Money in ${moneyIn}. ${SAME_AS_BANK_EXPORT}.`;
}

/** The whole week strip in words, for a screen reader. */
export function stripSummary(lines: number, checked: number, waiting: number, lookedAt: number): string {
  return `${plural(lines, "bank line", "bank lines")}. ${checked} checked. ${waiting} waiting. ${lookedAt} looked at by a person. The totals are the same as the bank export.`;
}

// ---------------------------------------------------------------- Start

/** "A made-up builder with 3 houses. 20 bank lines, with receipts and messages." */
export function sampleIntro(houses: number, lines: number): string {
  return `A made-up builder with ${plural(houses, "house", "houses")}. ${plural(lines, "bank line", "bank lines")}, with receipts and messages.`;
}

/** The report after "Check these files": "20 of 20 rows read. Money out 570,650.00. Money in 655,000.00. 12 photos. 9 messages in this week." */
export function filesReport(
  rowsRead: number,
  rowsTotal: number,
  moneyOut: string,
  moneyIn: string,
  photos: number,
  messages: number,
): string {
  return `${rowsRead} of ${plural(rowsTotal, "row", "rows")} read. Money out ${moneyOut}. Money in ${moneyIn}. ${plural(photos, "photo", "photos")}. ${plural(messages, "message", "messages")} in this week.`;
}

/** The first button on a phone: "You are the builder: answer 3 questions" */
export function builderStart(questions: number): string {
  return questions > 0
    ? `You are the builder: answer ${plural(questions, "question", "questions")}`
    : "You are the builder: open your page";
}

/** The switch of the live example: "Paper R-02 is on the desk" or "Paper R-02 is taken away" */
export function paperOnDesk(tag: string, onDesk: boolean): string {
  return onDesk ? `Paper ${tag} is on the desk` : `Paper ${tag} is taken away`;
}

/** "With every paper taken away, 6 of 20 payments are checked and the desk asks 31 questions." */
export function withEveryPaperAway(checked: number, total: number, questions: number): string {
  return `With every paper taken away, ${checked} of ${plural(total, "payment is", "payments are")} checked and the desk asks ${plural(questions, "question", "questions")}.`;
}

// ---------------------------------------------------------------- the review desk

/** The note a first-time visitor sees. Give the number of a waiting line when there is one. */
export function firstVisit(waitingLineNo?: number): string {
  const start = "Start here: press Enter to accept a checked payment.";
  return waitingLineNo === undefined ? start : `${start} Then open line ${waitingLineNo} to see the desk ask, not guess.`;
}

/** "20 lines" */
export function linesTotal(lines: number): string {
  return plural(lines, "line", "lines");
}

/** "No payments here. All 20 are still in the spreadsheet. Choose All to see them." */
export function noPaymentsHere(total: number): string {
  return `No payments here. All ${total} are still in the spreadsheet. Choose All to see them.`;
}

/** "Line 2 accepted. Next to look at: line 3." */
export function lineAccepted(lineNo: number, nextLineNo?: number): string {
  return nextLineNo === undefined
    ? `Line ${lineNo} accepted. A person has now looked at every line.`
    : `Line ${lineNo} accepted. Next to look at: line ${nextLineNo}.`;
}

/** "Line 16, Site: question 3 answered. 5 questions left." The field arrives as its word, such as "Site". */
export function questionAnswered(lineNo: number, field: string, questionNo: number, left: number): string {
  return `Line ${lineNo}, ${field}: question ${questionNo} answered. ${plural(left, "question", "questions")} left.`;
}

/** "Line 2, Site: accepted." */
export function fieldAccepted(lineNo: number, field: string): string {
  return `Line ${lineNo}, ${field}: accepted.`;
}

/** "Line 2, Site: changed to House 2." */
export function fieldChanged(lineNo: number, field: string, value: string): string {
  return `Line ${lineNo}, ${field}: changed to ${value}.`;
}

/** "Line 2, Site: now a question for the builder." */
export function fieldAsked(lineNo: number, field: string): string {
  return `Line ${lineNo}, ${field}: now a question for the builder.`;
}

/** "Line 2, Site: reopened. It is back to what the desk had." */
export function fieldReopened(lineNo: number, field: string): string {
  return `Line ${lineNo}, ${field}: reopened. It is back to what the desk had.`;
}

/** "Was: House 1": the value a field had before the reviewer changed it. */
export function was(oldValue: string): string {
  return `Was: ${oldValue}`;
}

/** "The desk filled in 3 fields." */
export function deskFilled(fields: number): string {
  return `The desk filled in ${plural(fields, "field", "fields")}.`;
}

/** "The desk asks 2 questions." */
export function deskAsks(questions: number): string {
  return `The desk asks ${plural(questions, "question", "questions")}.`;
}

/** "R-02 is set aside. 3 fields are now questions." */
export function evidenceSetAside(tag: string, fieldsNowAsked: number): string {
  if (fieldsNowAsked === 0) return `${tag} is set aside. No field rested on it alone.`;
  return `${tag} is set aside. ${plural(fieldsNowAsked, "field is now a question", "fields are now questions")}.`;
}

/** "R-02 is back on the desk." */
export function evidencePutBack(tag: string): string {
  return `${tag} is back on the desk.`;
}

/** "Paper R-11 is linked to line 16 by the reviewer. The difference stays on the screen." */
export function paperLinked(tag: string, lineNo: number): string {
  return `Paper ${tag} is linked to line ${lineNo} by the reviewer. The difference stays on the screen.`;
}

/** "Paper R-11 is no longer linked." */
export function paperUnlinked(tag: string): string {
  return `Paper ${tag} is no longer linked.`;
}

/** "A second photo of R-02. The paper counts once." */
export function secondPhotoOf(tag: string): string {
  return `A second photo of ${tag}. The paper counts once.`;
}

/** "Sent with the photo of R-04": a message that is the caption of a photo. */
export function captionOf(tag: string): string {
  return `Sent with the photo of ${tag}`;
}

/** "Follows line 5: Site": a refund takes this field from the line of its purchase. The field arrives as its word. */
export function followsLine(lineNo: number, field: string): string {
  return `Follows line ${lineNo}: ${field}`;
}

/** The words that stand in for a picture: "Photo of R-02, Invoice 2231. Made-up sample." The name arrives from the core. */
export function photoAlt(tag: string, paperName: string): string {
  return `Photo of ${tag}, ${paperName}. ${WORDS.tags.madeUpSample}.`;
}

/** For a recorded reading: "Read by {model} on {day}, saved. This page makes no AI call." */
export function readByModel(model: string, day: string): string {
  return `Read by ${model} on ${day}, saved. ${NO_AI_CALL}`;
}

/** "Entered by the reviewer on 2026-11-30": an answer the builder gave by voice. */
export function enteredByReviewerOn(day: string): string {
  return `${WORDS.states.enteredByReviewer} on ${day}`;
}

/** "Category is asked with this question." The field arrives as its word. */
export function alsoAsked(field: string): string {
  return `${field} is asked with this question.`;
}

// ---------------------------------------------------------------- Questions

/** "6 questions on 4 payments. 0 answered." */
export function questionsSummary(questions: number, payments: number, answered: number): string {
  return `${plural(questions, "question", "questions")} on ${plural(payments, "payment", "payments")}. ${answered} answered.`;
}

/** "Answered: 2": the heading of the list of answered questions. */
export function answeredHeading(answered: number): string {
  return `${WORDS.questions.states.answered}: ${answered}`;
}

/** "Taken back by our reviewer: 1": the heading of the answers that no longer count. */
export function takenBackHeading(answers: number): string {
  return `Taken back by our reviewer: ${answers}`;
}

/** The first line of the text that "Copy as a message" writes. The week arrives as its label. */
export function copyIntro(weekLabel: string): string {
  return `Questions about your payments, ${weekLabel}. Please reply with the number of the question and your answer. If you are not sure, say so. We will not guess.`;
}

/** One question in that text: "Q2. Thu 26 Nov, CITY HARDWARE MART, 3,450.00 paid out. What did this payment buy? Answers: ..." */
export function copyQuestion(
  tag: string,
  day: string,
  bankWords: string,
  paidText: string,
  question: string,
  answers: string,
): string {
  return `${tag}. ${day}, ${bankWords}, ${paidText}. ${question} Answers: ${answers}.`;
}

// ---------------------------------------------------------------- the builder's phone page

/** "Question 2 of 6" */
export function questionOf(questionNo: number, total: number): string {
  return `Question ${questionNo} of ${total}`;
}

/** "16 payments are checked. 4 need you." */
export function phoneSummary(checked: number, waiting: number): string {
  return `${plural(checked, "payment is", "payments are")} checked. ${plural(waiting, "needs", "need")} you.`;
}

/** "Saved: Small site items". The answer arrives as the words of the choice. */
export function savedAnswer(answer: string): string {
  return `Saved: ${answer}`;
}

/** The end of the phone page: "18 of 20 payments are checked. 2 stay open. That is fine: we will not guess." */
export function phoneEnd(checked: number, total: number, open: number): string {
  const done = `${checked} of ${plural(total, "payment is", "payments are")} checked.`;
  if (open === 0) return `${done} Nothing stays open.`;
  return `${done} ${plural(open, "stays", "stay")} open. ${WORDS.phone.openIsFine}`;
}

// ---------------------------------------------------------------- Sites

/** "Money out 570,650.00 on 17 payments" */
export function sitesHeading(moneyOut: string, payments: number): string {
  return `Money out ${moneyOut} on ${plural(payments, "payment", "payments")}`;
}

/** "3 payments wait for your answers." */
export function sitesWaiting(payments: number): string {
  return payments === 1 ? "1 payment waits for your answer." : `${payments} payments wait for your answers.`;
}

/** "1 payment waits for our reviewer." */
export function reviewerWaiting(payments: number): string {
  return payments === 1 ? "1 payment waits for our reviewer." : `${payments} payments wait for our reviewer.`;
}

/** One line of the money in list: "Line 14, House 3: 250,000.00" */
export function moneyInLine(lineNo: number, site: string, amount: string): string {
  return `Line ${lineNo}, ${site}: ${amount}`;
}

/** "Open the 3 payments behind this figure" */
export function openPaymentsBehind(payments: number): string {
  return payments === 1 ? "Open the payment behind this figure" : `Open the ${payments} payments behind this figure`;
}

// ---------------------------------------------------------------- answers saved by an older version

/** "1 saved action was not applied. See the list on the Send page." */
export function savedNotApplied(actions: number): string {
  return `${plural(actions, "saved action was", "saved actions were")} not applied. See the list on the Send page.`;
}

// ---------------------------------------------------------------- Score

/** "20 payments, 3 fields each: 60 fields." */
export function scoreFields(payments: number, fields: number): string {
  return `${plural(payments, "payment", "payments")}, 3 fields each: ${plural(fields, "field", "fields")}.`;
}

/** "Ran in 12 ms, in this browser." */
export function ranIn(milliseconds: number): string {
  return `Ran in ${milliseconds} ms, in this browser.`;
}

/** "38 of 60": a count under one of the five boxes. */
export function ofTotal(n: number, total: number): string {
  return `${n} of ${total}`;
}

/**
 * Who wrote the expected answers, built from three facts. A missing fact reads "not yet":
 * "The expected answers were drafted by: the co-founder. Confirmed by the founder on: not yet.
 * Checked by an accountant on: not yet."
 */
export function expectedAnswersBy(
  draftedBy: string | null | undefined,
  confirmedByFounderOn: string | null | undefined,
  checkedByAccountantOn: string | null | undefined,
): string {
  return (
    `The expected answers were drafted by: ${orNotYet(draftedBy)}. ` +
    `Confirmed by the founder on: ${orNotYet(confirmedByFounderOn)}. ` +
    `Checked by an accountant on: ${orNotYet(checkedByAccountantOn)}.`
  );
}

/** The stop bar of the Score page, shown when a guess or a wrong value is found. */
export function scoreStop(guessed: number, wrong: number): string {
  return `Stop. On the sample week the desk guessed ${plural(guessed, "field", "fields")} and filled ${plural(wrong, "field", "fields")} with a wrong value. See the lines below.`;
}

/** "After a fixed set of answers, 20 of 20 lines are checked and equal to the expected values." */
export function afterFixedAnswers(lines: number, total: number): string {
  return `After a fixed set of answers, ${lines} of ${plural(total, "line is", "lines are")} checked and equal to the expected values.`;
}

// ---------------------------------------------------------------- Sheet

/** SPEC, section 10: "Checked 10 of 20. Waiting 10. Looked at by a person: 0 of 20." */
export function checkedCounts(checked: number, total: number, waiting: number, lookedAt: number): string {
  return `Checked ${checked} of ${total}. Waiting ${waiting}. Looked at by a person: ${lookedAt} of ${total}.`;
}

/** SPEC, section 10: "Version: after 3 answers and 1 reviewer action" */
export function versionLine(answers: number, reviewerActions: number): string {
  return `Version: after ${plural(answers, "answer", "answers")} and ${plural(reviewerActions, "reviewer action", "reviewer actions")}`;
}

/** "4 payments, 6 questions": beside "Still waiting for an answer". */
export function stillWaiting(payments: number, questions: number): string {
  return `${plural(payments, "payment", "payments")}, ${plural(questions, "question", "questions")}`;
}

/** "0 of 20 payments": beside "Looked at by a person". */
export function lookedAtOf(lookedAt: number, total: number): string {
  return `${lookedAt} of ${plural(total, "payment", "payments")}`;
}

/** "ledger-desk-demo-builder-week-2026-11-23.xlsx, 2 tabs" */
export function fileNote(fileName: string, tabs: number): string {
  return `${fileName}, ${plural(tabs, "tab", "tabs")}`;
}

/** "Checked payments: 20": the button of a tab, with its number of rows. */
export function tabWithCount(tabName: string, rows: number): string {
  return `${tabName}: ${rows}`;
}

/** "All 20 bank lines are on the first tab. A line that waits says Waiting." */
export function allLinesOnFirstTab(lines: number): string {
  return `All ${lines} bank lines are on the first tab. A line that waits says ${WORDS.states.line.WAITING}.`;
}

/** Under the stop bar: "Bank export: money out 570,650.00. Spreadsheet: money out 567,200.00. The difference is 3,450.00." */
export function stopDetail(direction: "out" | "in", bankTotal: string, sheetTotal: string, difference: string): string {
  const label = direction === "out" ? "money out" : "money in";
  return `Bank export: ${label} ${bankTotal}. Spreadsheet: ${label} ${sheetTotal}. The difference is ${difference}.`;
}

/** "Line 16 is missing from the spreadsheet." */
export function lineMissing(lineNo: number): string {
  return `Line ${lineNo} is missing from the spreadsheet.`;
}

/** "Line 16 is in the spreadsheet twice." */
export function lineTwice(lineNo: number): string {
  return `Line ${lineNo} is in the spreadsheet twice.`;
}

/** The stop bar for any other check: "Stop. Check K5 did not pass: {what it proves}. Found: {what was found}." */
export function checkFailed(id: string, title: string, detail: string): string {
  const noDot = (text: string): string => text.trim().replace(/\.$/, "");
  return `Stop. Check ${id} did not pass: ${noDot(title)}. Found: ${noDot(detail)}.`;
}

// ---------------------------------------------------------------- errors

/** "Row 14, Amount: {the problem}". Row 0 means the whole file. The field arrives as its word. */
export function rowProblem(row: number, field: string, problem: string): string {
  return row === 0 ? problem : `Row ${row}, ${field}: ${problem}`;
}

/** "Rows 7 and 8 look the same. We kept both. If one is a mistake, remove it from the bank file and load the file again." */
export function twinRows(firstRow: number, secondRow: number): string {
  return `Rows ${firstRow} and ${secondRow} look the same. We kept both. If one is a mistake, remove it from the bank file and load the file again.`;
}

/** "There is no line 99. This week has 20 bank lines." */
export function noSuchLine(lineNo: number, total: number): string {
  return `There is no line ${lineNo}. This week has ${plural(total, "bank line", "bank lines")}.`;
}

/** "Paper R-10 shows 27,300.00 in all. The payments linked to it cannot add up to more. Unlink it from another payment first." */
export function overPaperTotal(tag: string, paperTotal: string): string {
  return `Paper ${tag} shows ${paperTotal} in all. The payments linked to it cannot add up to more. Unlink it from another payment first.`;
}

/** "This was not applied. {why}": an action the desk turned away, with the core's reason. */
export function notApplied(why: string): string {
  return `This was not applied. ${why}`;
}
