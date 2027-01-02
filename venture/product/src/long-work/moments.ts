// The four moments Ledger Desk tells people about by itself (my choice of 1 January 2027; docs/long-work.md),
// and the little the outbox keeps of each (spec.md, section 16). My co-founder's draft of 2 January 2027.
//
// A notice is written in the same transaction as the change it tells of, so neither happens without the
// other, and its ID comes from the process, so each moment of a process is told once. It holds no words of
// anyone's, no payment, no amount, no question and no file name: only which moment, when, how many questions
// or how it ended, until when it is news, and, for a review, which reviewer was asked.
import { z } from "zod";
import { ENDED, type ProcessState } from "../process/ids";

export const MOMENTS = ["week.answers_needed", "week.ready_for_review", "week.sent_back", "week.stopped"] as const;
export type Moment = (typeof MOMENTS)[number];

const Time = z.number().int();
// Every way a check can end but the good one, which has a moment of its own.
const STOPPED = ENDED.filter((state) => state !== "sent-back") as [ProcessState, ...ProcessState[]];

export const Notice = z.discriminatedUnion("name", [
	z.strictObject({ name: z.literal("week.answers_needed"), at: Time, questions: z.number().int().positive(), until: Time }),
	// `person` is only for choosing who is told. It never goes out.
	z.strictObject({ name: z.literal("week.ready_for_review"), at: Time, until: Time, person: z.string().min(1) }),
	z.strictObject({ name: z.literal("week.sent_back"), at: Time }),
	z.strictObject({ name: z.literal("week.stopped"), at: Time, state: z.enum(STOPPED) }),
]);
export type Notice = z.infer<typeof Notice>;

// The outbox row that tells of one moment of a week's process.
export const noticeEvent = (process: string, week: string, notice: Notice) => ({ id: `notice:${process}:${notice.name}`, kind: "notice" as const, week, payload: { ...notice } });
