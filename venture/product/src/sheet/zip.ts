// A ZIP file, written and read by Ledger Desk's own code (spec.md, section 12.3), because an .xlsx
// file is a ZIP of XML files and no package is added for it. Only what the spreadsheet needs: files
// stored as they are, without compression, so the same files always give the same bytes. The date
// of every file is the earliest a ZIP can hold (1 January 1980), never the time it was written.
//
// The reader reads only files stored this way, and checks each one's CRC-32, so a file that was
// changed or cut short after it was written is refused, never read as something else.

export interface ZipEntry {
	name: string;
	data: Uint8Array;
}

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const VERSION = 20;
// 1 January 1980, 00:00, as a ZIP writes a date and a time.
const DOS_DATE = (0 << 9) | (1 << 5) | 1;
const DOS_TIME = 0;

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		table[n] = c >>> 0;
	}
	return table;
})();

export function crc32(data: Uint8Array): number {
	let crc = 0xffffffff;
	for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

const ASCII_NAME = /^[\x21-\x7e]{1,200}$/;

export function zip(entries: readonly ZipEntry[]): Uint8Array {
	const names = new Set<string>();
	const encoder = new TextEncoder();
	const locals: Uint8Array[] = [];
	const centrals: Uint8Array[] = [];
	let offset = 0;
	for (const entry of entries) {
		if (!ASCII_NAME.test(entry.name)) throw new Error(`A ZIP file's name must be plain ASCII: ${JSON.stringify(entry.name)}`);
		if (names.has(entry.name)) throw new Error(`A ZIP file can't hold two files named ${entry.name}`);
		names.add(entry.name);
		const name = encoder.encode(entry.name);
		const crc = crc32(entry.data);
		const size = entry.data.length;

		const local = new Uint8Array(30 + name.length + size);
		const l = new DataView(local.buffer);
		l.setUint32(0, LOCAL, true);
		l.setUint16(4, VERSION, true);
		l.setUint16(6, 0, true); // flags
		l.setUint16(8, 0, true); // stored, not compressed
		l.setUint16(10, DOS_TIME, true);
		l.setUint16(12, DOS_DATE, true);
		l.setUint32(14, crc, true);
		l.setUint32(18, size, true);
		l.setUint32(22, size, true);
		l.setUint16(26, name.length, true);
		l.setUint16(28, 0, true); // no extra field
		local.set(name, 30);
		local.set(entry.data, 30 + name.length);
		locals.push(local);

		const central = new Uint8Array(46 + name.length);
		const c = new DataView(central.buffer);
		c.setUint32(0, CENTRAL, true);
		c.setUint16(4, VERSION, true);
		c.setUint16(6, VERSION, true);
		c.setUint16(8, 0, true);
		c.setUint16(10, 0, true);
		c.setUint16(12, DOS_TIME, true);
		c.setUint16(14, DOS_DATE, true);
		c.setUint32(16, crc, true);
		c.setUint32(20, size, true);
		c.setUint32(24, size, true);
		c.setUint16(28, name.length, true);
		c.setUint16(30, 0, true); // no extra field
		c.setUint16(32, 0, true); // no comment
		c.setUint16(34, 0, true); // disk 0
		c.setUint16(36, 0, true); // internal attributes
		c.setUint32(38, 0, true); // external attributes
		c.setUint32(42, offset, true);
		central.set(name, 46);
		centrals.push(central);

		offset += local.length;
	}
	const centralSize = centrals.reduce((total, part) => total + part.length, 0);
	const end = new Uint8Array(22);
	const e = new DataView(end.buffer);
	e.setUint32(0, END, true);
	e.setUint16(4, 0, true);
	e.setUint16(6, 0, true);
	e.setUint16(8, entries.length, true);
	e.setUint16(10, entries.length, true);
	e.setUint32(12, centralSize, true);
	e.setUint32(16, offset, true);
	e.setUint16(20, 0, true); // no comment

	const out = new Uint8Array(offset + centralSize + end.length);
	let at = 0;
	for (const part of [...locals, ...centrals, end]) {
		out.set(part, at);
		at += part.length;
	}
	return out;
}

// The files of a ZIP written as zip() writes them. Throws on anything else, or on a damaged file.
export function unzip(bytes: Uint8Array): Map<string, Uint8Array> {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const fail = (why: string): never => {
		throw new Error(`This ZIP file can't be read: ${why}.`);
	};
	if (bytes.length < 22) fail("it is too short");
	const endAt = bytes.length - 22;
	if (view.getUint32(endAt, true) !== END) fail("it doesn't end as a ZIP file does, or it has a comment");
	const count = view.getUint16(endAt + 10, true);
	const centralSize = view.getUint32(endAt + 12, true);
	const centralAt = view.getUint32(endAt + 16, true);
	if (centralAt + centralSize !== endAt) fail("its list of files isn't where it says");
	const decoder = new TextDecoder("utf-8", { fatal: true });
	const files = new Map<string, Uint8Array>();
	let at = centralAt;
	for (let index = 0; index < count; index++) {
		if (at + 46 > endAt || view.getUint32(at, true) !== CENTRAL) fail(`entry ${index + 1} of its list isn't one`);
		const method = view.getUint16(at + 10, true);
		const crc = view.getUint32(at + 16, true);
		const size = view.getUint32(at + 20, true);
		const stored = view.getUint32(at + 24, true);
		const nameLength = view.getUint16(at + 28, true);
		const extra = view.getUint16(at + 30, true);
		const comment = view.getUint16(at + 32, true);
		const localAt = view.getUint32(at + 42, true);
		const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
		if (method !== 0 || size !== stored) fail(`${name} is compressed`);
		if (localAt + 30 > centralAt || view.getUint32(localAt, true) !== LOCAL) fail(`${name} isn't where the list says`);
		const localName = view.getUint16(localAt + 26, true);
		const localExtra = view.getUint16(localAt + 28, true);
		if (localName !== nameLength || decoder.decode(bytes.subarray(localAt + 30, localAt + 30 + localName)) !== name) fail(`${name} has another name where it is stored`);
		const dataAt = localAt + 30 + localName + localExtra;
		if (dataAt + size > centralAt) fail(`${name} runs past the end of the files`);
		const data = bytes.slice(dataAt, dataAt + size);
		if (crc32(data) !== crc) fail(`${name} was changed or damaged after it was written`);
		if (files.has(name)) fail(`it holds two files named ${name}`);
		files.set(name, data);
		at += 46 + nameLength + extra + comment;
	}
	if (at !== endAt) fail("its list of files is longer than it says");
	return files;
}
