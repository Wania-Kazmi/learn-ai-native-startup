# Consent script and privacy rules

*Step 11, 13 December 2026. My co-founder's draft, in English, my choice of 13 December 2026: I say it in the language the person prefers. I read it before every interview and follow the rules below. Words in [square brackets] are placeholders, or choices still open. Nothing here is legal advice. Labels as in [target-profile.md](target-profile.md).*

*(31 December 2026, my co-founder's changes, before any interview: "before I build anything" is gone, because an early test version exists; item 3 names the tracker's line of codes; item 7 says "AI tools".)*

## Before the talk

When someone agrees to talk, my reply says I'll ask about notes first ("After a yes" in [outreach.md](outreach.md)).

- A Pakistani university's research-ethics guideline asks for consent in simple words, preferably in the local language. It allows exceptions to written consent for telephone surveys, and for people who can't read or write ([AKU guideline](https://www.aku.edu/research/urc/erc/Documents/Guidelines%20for%20Research%20Ethics%20for%20SSHA.pdf), *public research*; written for the university's own researchers).
- The 2023 census counted about four in ten people aged 10 and over as not literate ([Dawn, 19 July 2024](https://www.dawn.com/news/1846604), *public research*).

So I read the script aloud and ask for a spoken yes, rather than hand over a sheet *(my co-founder's reading)*.

## What I say at the start

1. **Who I am.** "I'm [my first name]. I'm starting a company for house builders, and I'm learning how builders keep track of payments on their sites today." If they ask whether anything is built: "There is an early test version, with made-up data only."
2. **Why, and how long.** "I'd like to hear about the last few times things happened on your sites. There are no right or wrong answers. It takes about [20] minutes, and I won't try to sell you anything while I ask my questions." [If I'll ask about a paid trial at the end, choice 1 in [outreach.md](outreach.md): "At the very end, I may ask whether you'd like to hear about a paid trial. No is a fine answer."]
3. **Notes.** "May I take notes? My full notes stay in a private place, and I delete them by [date]. From them I write a short summary, with no name, company or place in it, for my project's files, which anyone can read online. My project's files also keep one line of codes for each person I contact, with no name in it."
   - If they say no, I write no notes, during or after the talk, and it doesn't become an interview file. In the tracker, their `consent` column says `declined`.
   - Whether I then thank them and stop, or listen anyway, is *mine to decide before interview 1*.
4. **Recording, only if they agree.** "May I also record the sound, only to check my notes later? If you'd rather not, I'll just take notes." If yes: "I've started recording. Can you say again that you're happy for me to record?"
5. **Stopping.** "You can skip any question or stop at any time. Later, you can ask me to delete my full notes and any recording, and to take the summary out of my project's files, though a copy made before then may stay online."
6. **What I won't ask for.** "I won't ask for account numbers, your ID card number, passwords or codes, or for any papers today."
7. **Who sees it.** "I may quote a few of your words, without your name. The academy I'm studying with may ask to see one interview's full notes, privately on a call, to check it was real. I use online AI tools to help me sort my notes, but only after I've taken out anything that could identify you, and never the recording." [For builders my accountant introduced: what my accountant sees, from choice 3 in [outreach.md](outreach.md).]
8. **For a clerk or supervisor, also:** [my promise about their employer, only once I've made choice 6 in [outreach.md](outreach.md)].
9. **Questions.** "Do you have any questions before we start? Is it all right to go ahead?"

At the end: "Thank you. If you ever want me to delete my notes, tell me and I will." The same day, I write the consent code in the tracker (`notes`, `notes+recording` or `declined`), never the person's details.

Where these parts come from:
- This step's README lists who I am, why, how notes are kept, that they can stop at any time, and recording only if they agree.
- UK government research guidance lists what informed consent covers, including how long data is kept and the right to withdraw ([GOV.UK Service Manual](https://www.gov.uk/service-manual/user-research/getting-users-consent-for-research), *public research*; written for UK law, used here only as a model).
- The ICC/ESOMAR research code asks researchers to identify themselves, and lets people withdraw at any time ([ICC/ESOMAR code, 2025](https://community.esomar.org/uploads/public/knowledge-and-standards/codes-and-guidelines/ICCESOMAR-International-Code_English.pdf), article 4; a voluntary code).

## My privacy rules for every conversation

1. **Names and numbers live only in my private list.** It is kept outside the repo folder, in an encrypted folder or a private drive with two-factor sign-in ([docs/privacy-and-evidence.md](../../../docs/privacy-and-evidence.md)). The list carries each person's contact ID from the tracker.
2. **The repo gets codes and anonymized notes only:** the tracker, and step 12's notes (role, segment, size band, date, short quotes). Never a name, a number, a company, a place or a photo. My fork is public, so anyone can read what's there.
3. **Raw notes and recordings stay private,** and I delete them by [date] *(mine to set: a fixed date late enough for grading, which comes only after I submit my work, once, through the form; a grader may ask to see one interview's consent and raw notes on a private call)*.
4. **Recordings never go into an AI tool,** and notes go in only after I've anonymized them and checked them again.
   - The ICC/ESOMAR code counts a sound recording as a direct identifier, like a name or a phone number (its definition of personal data, note 3).
   - It also bars sending personal data to another country without the person's consent ([ICC/ESOMAR code](https://community.esomar.org/uploads/public/knowledge-and-standards/codes-and-guidelines/ICCESOMAR-International-Code_English.pdf), article 6(g); a voluntary code).
   - Online AI tools may run in other countries *(my co-founder's reading)*.
5. **No detail that points to one builder.** No area, street, housing society, site name or client's country in notes or quotes: I write "a client abroad". The same code warns that small samples can identify people ([ICC/ESOMAR code](https://community.esomar.org/uploads/public/knowledge-and-standards/codes-and-guidelines/ICCESOMAR-International-Code_English.pdf), article 6(c)).
6. **Quotes are short,** 15 words at most, and identifying words become [plain words in brackets], as my interview-debrief skill does.
7. **If someone withdraws,** I do four things:
   - delete their raw notes and recording;
   - remove their interview file;
   - set their tracker status to `withdrawn`;
   - recount any synthesis that used them.

   A file already pushed stays in my public repo's history. If they want it gone from there too, I follow "If something slips into Git" in [docs/privacy-and-evidence.md](../../../docs/privacy-and-evidence.md).
8. **If something slips into Git,** I follow the steps in [docs/privacy-and-evidence.md](../../../docs/privacy-and-evidence.md).

## The law where I work *(public research; not legal advice)*

- **No data protection act yet.** As of 13 December 2026, Pakistan has no comprehensive personal data protection law in force.
  - A June 2026 report on the IT ministry's draft data policy says the policy will be updated once such a law is enacted ([Dawn, 30 June 2026](https://www.dawn.com/news/2011804)).
  - An August column says the bill has sat in draft since 2018 ([Dawn, 7 August 2026](https://www.dawn.com/news/2021159)).
  - A private member's bill of 2023 was neither passed nor rejected by its Senate committee, and was disposed of ([Senate of Pakistan](https://www.senate.gov.pk/en/billsummary.php?bid=1182)).
  - The agents found no report of a law passed since *(searched 13 December 2026)*.
- **Unwanted messages.** Pakistan's cybercrime law, PECA 2016, makes it an offence to send unsolicited information without permission ([PECA, sections 2, 24 and 25, a compilation to 2025](https://www.sja.gos.pk/assets/Updated_Laws/The%20Prevention%20of%20Electronic%20Crimes%20Act%2C%20Rules%20Final%20Index%20%28%20Upto%20date%202025%29.pdf)).
  - Unsolicited means sent for commercial and marketing purposes against the person's explicit refusal, and direct marketers must offer a way to unsubscribe.
  - The same law treats repeated contact meant to coerce, intimidate or harass, despite a clear sign that someone isn't interested, as cyber stalking.
  - My cadence stops at the first no.
- **Recording.** In March 2026, a news report says, the Supreme Court made two rulings ([The Express Tribune, 10 March 2026](https://tribune.com.pk/story/2596741/secret-recording-of-private-talks-illegal-sc)):
  - secretly recording a private conversation to use it for extortion or other illegal ends is criminal;
  - secretly recording a citizen's private conversation and using it in court breaches the right to privacy.

  No rule was found on whether one person's consent is enough to record a call *(not found)*. So I always ask, and I record their yes.
- **Platforms.** WhatsApp ([Help Center](https://faq.whatsapp.com/361005896189245/?locale=en_US)) and LinkedIn ([community policies](https://www.linkedin.com/legal/professional-community-policies)) restrict unwanted, repeated or bulk messages. Meta's [spam policy](https://transparency.meta.com/policies/community-standards/spam/) bars posting or engaging at very high frequencies. My outreach rules follow them ([outreach.md](outreach.md)).
- **Before the pilot,** when builders send real records, I check the law again with a qualified local lawyer.
