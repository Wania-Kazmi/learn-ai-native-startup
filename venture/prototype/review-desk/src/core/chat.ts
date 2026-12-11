// Reads a chat export into messages and photo sends. SPEC.md section 7.
//
// A chat line looks like:
//   23/11/2026, 16:20 - Site supervisor: R04.png (file attached)
//   The bricks have come, 2 trolleys. The count is complete.
// The first line starts a new entry. Any line that does not start with a date
// belongs to the entry above it. Text sent with a photo is that photo's caption.
import { parseDay, type Day } from "./dates.ts";
import type { Message, PhotoSend, Role } from "./types.ts";

const ENTRY = /^(\d{1,2})\/(\d{1,2})\/(\d{4}), (\d{1,2}:\d{2}) - ([^:]+): (.*)$/;
const ATTACHED = /^(\S+)\.[A-Za-z0-9]+ \(file attached\)$/;

export function parseChatExport(
  text: string,
  senders: Record<string, Role>,
  opts: { dateOrder?: "DMY" | "MDY" } = {},
): { messages: Message[]; photoSends: PhotoSend[] } {
  type Entry = { date: Day; time: string; sender: string; lines: string[] };
  const entries: Entry[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const m = ENTRY.exec(line);
    if (m) {
      // Chat exports write the day first unless told otherwise.
      const [day, month] = opts.dateOrder === "MDY" ? [m[2]!, m[1]!] : [m[1]!, m[2]!];
      const date = parseDay(`${m[3]}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
      entries.push({ date, time: m[4]!.padStart(5, "0"), sender: m[5]!.trim(), lines: [m[6]!] });
    } else if (entries.length > 0 && line.trim() !== "") {
      entries[entries.length - 1]!.lines.push(line);
    }
  }

  const messages: Message[] = [];
  const photoSends: PhotoSend[] = [];
  for (const entry of entries) {
    const role: Role = senders[entry.sender] ?? "other";
    const attached = ATTACHED.exec(entry.lines[0]!.trim());
    let words = entry.lines;
    let captionOf: string | undefined;
    if (attached) {
      captionOf = attached[1]!;
      photoSends.push({ receiptId: captionOf, date: entry.date, time: entry.time, sender: entry.sender, role });
      words = entry.lines.slice(1);
    }
    const textOfMessage = words.join("\n").trim();
    if (textOfMessage === "") continue; // a photo sent with no caption
    const message: Message = {
      id: `M${String(messages.length + 1).padStart(2, "0")}`,
      date: entry.date,
      time: entry.time,
      sender: entry.sender,
      role,
      text: textOfMessage,
    };
    if (captionOf !== undefined) message.captionOf = captionOf;
    messages.push(message);
  }
  return { messages, photoSends };
}
