/// <reference lib="webworker" />
import { open, type Exports } from './wasm';
import type { FromBand, ToBand } from './messages';

let blood: Exports;
let part: 'ink' | 'vein';
let font = 0;
let letters = 0;
let at = 0n;
let [w, h] = [0, 0];
let out = 0;
let room = 0;

function put(bytes: Uint8Array) {
	const p = blood.blood_alloc(bytes.length || 1, 16) >>> 0;
	new Uint8Array(blood.memory.buffer).set(bytes, p);
	return p;
}

function size(wide: number, high: number) {
	// The liquid lives in a pool of one shape, so another shape needs a new one.
	const same = Math.abs(wide / high - w / h) < 0.01;
	[w, h] = [wide, high];
	if (part === 'vein') {
		if (at) blood.vein_size(at, w, h);
		else at = blood.vein_open(w, h);
	} else if (at && same) blood.ink_size(at, w, h);
	else {
		if (at) blood.ink_close(at);
		at = blood.ink_open(w, h, letters, font);
	}
}

function show(top: number, rows: number, open: number, turn: number) {
	const long = w * rows;
	if (long > room) {
		if (room) blood.blood_free(out, room * 4);
		room = Math.ceil(long * 1.25);
		out = blood.blood_alloc(room * 4, 16) >>> 0;
	}
	if (part === 'ink') blood.ink_show(at, top, out, long);
	else blood.vein_show(at, open, turn, top, out, long);
	return long * 4;
}

// Milliseconds for one pixel, once the code is warm.
function probe() {
	size(480, 270);
	if (part === 'vein') blood.vein_drift(at, 16, 0, 0, 0);
	const took: number[] = [];
	for (let i = 0; i < 9; i++) {
		const from = performance.now();
		show(0, 270, 1, 0);
		took.push(performance.now() - from);
	}
	// The others have not moved yet, so this one starts over with them.
	if (part === 'vein') blood.vein_close(at);
	else blood.ink_close(at);
	at = 0n;
	return took.sort((a, b) => a - b)[4] / (480 * 270);
}

self.onmessage = async ({ data }: MessageEvent<ToBand>) => {
	const { port } = data;
	const tell = (message: FromBand, give: Transferable[] = []) => port.postMessage(message, give);
	try {
		blood = await open(data.module);
		part = data.part;
		if (data.font) {
			font = data.font.byteLength;
			letters = put(new Uint8Array(data.font));
		}
		port.onmessage = ({ data: job }) => {
			const from = performance.now();
			if (job.size) size(job.size[0], job.size[1]);
			for (const call of job.calls) {
				if (call[0] === 'spell') {
					const bytes = new TextEncoder().encode(call[1]);
					const p = put(bytes);
					blood.ink_spell(at, p, bytes.length);
					blood.blood_free(p, bytes.length || 1);
				} else if (call[0] === 'step') for (let i = 0; i < call[1]; i++) blood.ink_step(at);
				else if (call[0] === 'touch') blood.ink_touch(at, call[1], call[2], call[3]);
				else if (call[0] === 'splash') blood.ink_splash(at, call[1], call[2], call[3]);
				else if (call[0] === 'drift') blood.vein_drift(at, call[1], call[2], call[3], call[4]);
				else blood.vein_jump(at);
			}
			const bytes = show(job.top, job.rows, job.open, job.turn);
			// The number of rows changes a little all the time, so there is some room to spare.
			const old = job.pixels;
			const fits = old && old.byteLength >= bytes && old.byteLength < bytes * 2;
			const pixels = fits ? old : new ArrayBuffer(Math.ceil(bytes / 3.2) * 4);
			new Uint8Array(pixels).set(new Uint8Array(blood.memory.buffer, out, bytes));
			tell({ type: 'band', pixels, took: performance.now() - from }, [pixels]);
		};
		tell({ type: 'fit', each: data.probes ? probe() : 0 });
	} catch (error) {
		tell({ type: 'failed', why: String(error) });
	}
};
