// A small WebSocket-to-TCP proxy, for the tests only (spec.md, section 6). Neon's driver talks to
// Postgres over a WebSocket, through Neon's own proxy. On my Mac there is no Neon, so this stands in
// for it: it takes the driver's WebSocket and passes its bytes to the throwaway Postgres, and back.
//
// It runs in Node, in Vitest's global setup, never in the Worker. It uses no package: the
// WebSocket handshake and frames are written out here (RFC 6455), with only what the driver sends.
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import net from "node:net";

const ACCEPT_SUFFIX = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const OP_CONTINUATION = 0x0;
const OP_TEXT = 0x1;
const OP_BINARY = 0x2;
const OP_CLOSE = 0x8;
const OP_PING = 0x9;
const OP_PONG = 0xa;

// One frame from the proxy to the driver. A server never masks its frames.
function frame(payload: Buffer, opcode = OP_BINARY): Buffer {
	const length = payload.length;
	let head: Buffer;
	if (length < 126) {
		head = Buffer.from([0x80 | opcode, length]);
	} else if (length < 65536) {
		head = Buffer.alloc(4);
		head[0] = 0x80 | opcode;
		head[1] = 126;
		head.writeUInt16BE(length, 2);
	} else {
		head = Buffer.alloc(10);
		head[0] = 0x80 | opcode;
		head[1] = 127;
		head.writeBigUInt64BE(BigInt(length), 2);
	}
	return Buffer.concat([head, payload]);
}

export interface WsProxy {
	// The port it listens on, at 127.0.0.1.
	port: number;
	// Stops the proxy: closes every connection still open, then the server.
	close(): Promise<void>;
}

// Starts the proxy on 127.0.0.1:port. The driver asks for `/v1?address=<host>:<port>`, and the
// proxy connects only to the one Postgres it was started for.
export function startWsProxy(port: number, postgresPort: number): Promise<WsProxy> {
	// Every connection open now, the driver's and Postgres's, so that close() can end them all: a
	// connection a test left open would otherwise keep the proxy, and the test run, from ending.
	const open = new Set<net.Socket>();
	const track = (connection: net.Socket) => {
		open.add(connection);
		connection.on("close", () => open.delete(connection));
	};
	const server = createServer((_request, response) => {
		response.writeHead(426).end();
	});
	server.on("upgrade", (request, socket: net.Socket) => {
		track(socket);
		const url = new URL(request.url ?? "/", "http://proxy");
		const key = request.headers["sec-websocket-key"];
		const address = url.searchParams.get("address") ?? "";
		if (typeof key !== "string" || address !== `127.0.0.1:${postgresPort}`) {
			socket.destroy();
			return;
		}
		const accept = createHash("sha1").update(key + ACCEPT_SUFFIX).digest("base64");
		socket.write(
			"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
		);
		const postgres = net.connect(postgresPort, "127.0.0.1");
		track(postgres);
		let pending = Buffer.alloc(0);
		postgres.on("data", (bytes: Buffer) => socket.write(frame(bytes)));
		postgres.on("close", () => socket.end());
		postgres.on("error", () => socket.destroy());
		socket.on("close", () => postgres.destroy());
		socket.on("error", () => postgres.destroy());
		socket.on("data", (bytes: Buffer) => {
			pending = Buffer.concat([pending, bytes]);
			for (;;) {
				if (pending.length < 2) return;
				const first = pending[0] ?? 0;
				const second = pending[1] ?? 0;
				const opcode = first & 0x0f;
				let length = second & 0x7f;
				let offset = 2;
				if (length === 126) {
					if (pending.length < 4) return;
					length = pending.readUInt16BE(2);
					offset = 4;
				} else if (length === 127) {
					if (pending.length < 10) return;
					length = Number(pending.readBigUInt64BE(2));
					offset = 10;
				}
				const masked = (second & 0x80) !== 0;
				const maskAt = offset;
				if (masked) offset += 4;
				if (pending.length < offset + length) return;
				const payload = Buffer.from(pending.subarray(offset, offset + length));
				if (masked) {
					for (let i = 0; i < length; i++) payload[i] = (payload[i] ?? 0) ^ (pending[maskAt + (i % 4)] ?? 0);
				}
				pending = pending.subarray(offset + length);
				if (opcode === OP_CLOSE) {
					socket.end(frame(Buffer.alloc(0), OP_CLOSE));
					postgres.end();
					return;
				}
				if (opcode === OP_PING) {
					socket.write(frame(payload, OP_PONG));
					continue;
				}
				if (opcode === OP_CONTINUATION || opcode === OP_TEXT || opcode === OP_BINARY) postgres.write(payload);
			}
		});
	});
	const close = () =>
		new Promise<void>((resolve) => {
			for (const connection of open) connection.destroy();
			server.close(() => resolve());
		});
	return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve({ port, close })));
}
