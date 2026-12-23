// A paper's file (spec.md, section 4): a JPEG, PNG, GIF, WebP or PDF, of at most 5 MB. Its kind is
// worked out from its first bytes, never from its name or from what a sender says it is.

export const MAX_PAPER_BYTES = 5 * 1024 * 1024;

export type PaperMediaType = "image/jpeg" | "image/png" | "image/gif" | "image/webp" | "application/pdf";

const starts = (bytes: Uint8Array, prefix: readonly number[], at = 0): boolean =>
	bytes.length >= at + prefix.length && prefix.every((byte, index) => bytes[at + index] === byte);

// The file's kind, or undefined when it is none of the five.
export function sniffMediaType(bytes: Uint8Array): PaperMediaType | undefined {
	if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
	if (starts(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
	if (starts(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || starts(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])) return "image/gif";
	if (starts(bytes, [0x52, 0x49, 0x46, 0x46]) && starts(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
	if (starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
	return undefined;
}

// Whether the model library can look at the file: pictures only. A PDF is kept, but read as
// unreadable in this step.
export function isPicture(mediaType: PaperMediaType): boolean {
	return mediaType !== "application/pdf";
}
