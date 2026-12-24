// A grey picture as a PNG file (jobs/made-up.ts), with the web's own compression, so it needs no
// package and runs the same in Node and in the Workers runtime. One byte a dot: 0 is black, 255 is
// white. PNG's format: a signature, then chunks (IHDR, IDAT, IEND), each with a CRC-32 check.

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		table[n] = c >>> 0;
	}
	return table;
})();

export function crc32(bytes: Uint8Array): number {
	let crc = 0xffffffff;
	for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

function u32(value: number): number[] {
	return [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];
}

function chunk(type: string, data: Uint8Array): Uint8Array {
	const typed = new Uint8Array([...new TextEncoder().encode(type), ...data]);
	return new Uint8Array([...u32(data.length), ...typed, ...u32(crc32(typed))]);
}

// zlib's format (RFC 1950), which PNG's IDAT chunk holds: the web's "deflate" compression stream.
async function zlib(bytes: Uint8Array): Promise<Uint8Array> {
	const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate"));
	return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function greyPng(width: number, height: number, dots: Uint8Array): Promise<Uint8Array> {
	if (dots.length !== width * height) throw new Error(`A ${width} by ${height} picture has ${width * height} dots, not ${dots.length}.`);
	// Each row starts with its filter byte: 0, no filter.
	const rows = new Uint8Array((width + 1) * height);
	for (let y = 0; y < height; y++) rows.set(dots.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
	// Width, height, 8 bits a dot, grey (colour type 0), the standard compression and filters, no interlace.
	const header = new Uint8Array([...u32(width), ...u32(height), 8, 0, 0, 0, 0]);
	const parts = [new Uint8Array(SIGNATURE), chunk("IHDR", header), chunk("IDAT", await zlib(rows)), chunk("IEND", new Uint8Array())];
	const file = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
	let at = 0;
	for (const part of parts) {
		file.set(part, at);
		at += part.length;
	}
	return file;
}
