/// <reference lib="webworker" />
import { open } from './wasm';
import type { Call, FromBand, FromWorker, Job, ToWorker } from './messages';

const STEP = 1000 / 60;
/** What a frame may take. The rest of the sixtieth is for putting it on the canvas. */
const BUDGET = 14;
/** Side by side the cores are slower than one of them alone. */
const CROWD = 1.6;
const send = (message: FromWorker) => self.postMessage(message);

let canvas: OffscreenCanvas;
let paint: OffscreenCanvasRenderingContext2D;
let tick: (now: number) => void = () => {};
let listen: (message: ToWorker) => void = () => {};
let rest: () => void = () => {};
let running = false;
let still = false;
let gap = 0;
let last = 0;
let booked = false;

function book() {
	if (booked) return;
	booked = true;
	const next = (now: number) => {
		booked = false;
		if (!running) return;
		if (now - last >= gap - 2) tick(now);
		if (!still) book();
	};
	if ('requestAnimationFrame' in self) self.requestAnimationFrame(next);
	else setTimeout(() => next(performance.now()), 16);
}

/**
 * Every band holds the whole state and hears the same calls in the same order, so their parts belong
 * together. A new picture starts when the last one is shown.
 */
class Crew {
	private calls: Call[] = [];
	private parts: { pixels?: ArrayBuffer; top: number; rows: number; share: number }[];
	private away = 0;
	private fresh = false;
	private late = false;
	private stale = true;
	private resized = true;
	private pace = 0;
	private frames = 0;
	w = 0;
	h = 0;
	scale = 1;

	constructor(
		private ports: MessagePort[],
		private full: [number, number],
		each: number,
		private frame: (now: number, since: number) => { calls: Call[]; open: number; turn: number }
	) {
		this.parts = ports.map(() => ({ top: 0, rows: 0, share: 1 / ports.length }));
		ports.forEach((port, i) => {
			port.onmessage = ({ data }: MessageEvent<FromBand>) => {
				if (data.type !== 'band') return;
				const part = this.parts[i];
				part.pixels = data.pixels;
				took[i] = data.took;
				if (--this.away) return;
				this.fresh = true;
				this.level(took);
				if (still) book();
			};
		});
		const took = ports.map(() => 0);
		this.size(Math.sqrt((BUDGET * ports.length) / (each * CROWD * full[0] * full[1])));
	}

	private size(scale: number) {
		this.scale = Math.min(Math.max(scale, 0.45), 1);
		this.w = Math.round(this.full[0] * this.scale);
		this.h = Math.round(this.full[1] * this.scale);
		this.resized = true;
	}

	reshape(w: number, h: number) {
		const area = this.full[0] * this.full[1] * this.scale ** 2;
		this.full = [w, h];
		this.size(Math.sqrt(area / (w * h)));
		this.stale = true;
	}

	call(...calls: Call[]) {
		this.calls.push(...calls);
		this.stale = true;
	}

	// Gives rows from the slow ones to the fast ones, and fewer pixels to all if they cannot keep up.
	private level(took: number[]) {
		const most = Math.max(...took);
		send({ type: 'drew', took: most });
		const mean = took.reduce((a, b) => a + b) / took.length;
		this.parts.forEach((part, i) => (part.share *= (mean / Math.max(took[i], 0.1)) ** 0.15));
		const sum = this.parts.reduce((a, p) => a + p.share, 0);
		for (const part of this.parts) part.share /= sum;
		this.pace = this.pace ? this.pace * 0.92 + most * 0.08 : most;
		if (still || ++this.frames < 40) return;
		const off = this.pace / BUDGET;
		if (off > 1.2 || (off < 0.65 && this.scale < 1)) {
			this.size(this.scale / Math.sqrt(off));
			this.pace = 0;
		}
		this.frames = 0;
	}

	private drawn: [number, number] = [0, 0];

	/** Leaves nothing on the canvas, whatever is still being drawn. */
	clear() {
		paint.clearRect(0, 0, canvas.width, canvas.height);
		this.late = this.fresh || this.away > 0;
	}

	tick(now: number) {
		if (this.away) return;
		if (this.fresh && this.late) this.fresh = this.late = false;
		if (this.fresh) {
			const [w, h] = this.drawn;
			if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
			for (const { pixels, top, rows } of this.parts)
				if (rows) {
					const seen = new Uint8ClampedArray(pixels!, 0, w * rows * 4);
					paint.putImageData(new ImageData(seen, w, rows), 0, top);
				}
			this.fresh = false;
		}
		if (still && !this.stale) return;
		this.stale = false;
		const { calls, open, turn } = this.frame(now, last ? now - last : 0);
		last = now;
		const all = [...this.calls, ...calls];
		this.calls = [];
		this.drawn = [this.w, this.h];
		this.away = this.ports.length;
		let top = 0;
		let share = 0;
		this.parts.forEach((part, i) => {
			share += part.share;
			const end = i === this.parts.length - 1 ? this.h : Math.round(this.h * share);
			part.top = top;
			part.rows = end - top;
			top = end;
			const job: Job = {
				size: this.resized ? this.drawn : undefined,
				calls: all,
				top: part.top,
				rows: part.rows,
				open,
				turn,
				pixels: part.pixels
			};
			this.ports[i].postMessage(job, part.pixels ? [part.pixels] : []);
		});
		this.resized = false;
	}
}

function ink(ports: MessagePort[], full: [number, number], each: number) {
	let word = '';
	let owed = 0;
	const crew = new Crew(ports, full, each, (_, since) => {
		if (still) return { calls: [], open: 1, turn: 0 };
		owed = Math.min(owed + since, STEP * 3);
		const steps = Math.floor(owed / STEP + 0.01);
		owed = Math.max(owed - steps * STEP, 0);
		return { calls: [['step', steps]], open: 1, turn: 0 };
	});
	const spell = () => {
		crew.call(['spell', word]);
		if (still) crew.call(['step', 200]);
	};
	tick = (now) => crew.tick(now);
	listen = (m) => {
		if (m.type === 'spell') {
			word = m.word;
			spell();
		} else if (m.type === 'touch')
			crew.call(['touch', m.x * crew.scale, m.y * crew.scale, m.holds ? 1 : 0]);
		else if (m.type === 'splash')
			crew.call(['splash', m.x * crew.scale, m.y * crew.scale, m.force]);
		else if (m.type === 'size') {
			crew.reshape(m.w, m.h);
			if (word) spell();
		}
	};
}

function vein(ports: MessagePort[], full: [number, number], each: number) {
	let opened = 0;
	let rush = 0;
	let eye = [0, 0];
	const crew = new Crew(ports, full, each, (now, since) => {
		rush *= Math.exp(-since * 0.0035);
		return {
			calls: [['drift', now, eye[0], eye[1], still ? 0 : rush]],
			open: opened,
			turn: now * 0.0021
		};
	});
	tick = (now) => crew.tick(now);
	listen = (m) => {
		if (m.type === 'open') opened = m.open;
		else if (m.type === 'rush') rush = Math.min(rush + m.by, 7);
		else if (m.type === 'eye') eye = [m.x, m.y];
		else if (m.type === 'jump') crew.call(['jump']);
		else if (m.type === 'size') crew.reshape(m.w, m.h);
		if (m.type === 'open') crew.call();
	};
	rest = () => {
		if (opened <= 0) crew.clear();
	};
}

async function heart(module: WebAssembly.Module, wide: number, high: number) {
	const blood = await open(module);
	let [yaw, pitch, pace, phase] = [0.35, 0.06, 1.1, 0];
	const room = (w: number, h: number) => blood.blood_alloc(w * h * 4, 16) >>> 0;
	const [pw, ph] = [300, Math.round((300 * high) / wide)];
	const [trial, spare] = [blood.heart_open(pw, ph, 72), room(pw, ph)];
	const took: number[] = [];
	for (let i = 0; i < 7; i++) {
		const from = performance.now();
		blood.heart_show(trial, 0.5, 0.3, 0, spare, pw * ph);
		took.push(performance.now() - from);
	}
	const each = took.sort((a, b) => a - b)[3] / (pw * ph);
	const scale = Math.min(Math.sqrt(BUDGET / each / (wide * high)), 1);
	const [w, h] = [Math.round(wide * scale), Math.round(high * scale)];
	const [at, out] = [blood.heart_open(w, h, 72), room(w, h)];
	[canvas.width, canvas.height] = [w, h];
	listen = (m) => {
		if (m.type === 'turn') [yaw, pitch] = [m.yaw, m.pitch];
		else if (m.type === 'pace') pace = m.pace;
	};
	tick = (now) => {
		const from = performance.now();
		phase = (phase + (Math.min(now - (last || now), 100) / 1000) * pace) % 1;
		last = now;
		const sway = still ? 0 : Math.sin(now * 0.0007) * 0.22;
		blood.heart_show(at, still ? 0.6 : phase * 0.95, yaw + sway, pitch, out, w * h);
		// Memory that grew has a new buffer, so the view is made afresh every time.
		const pixels = new Uint8ClampedArray(blood.memory.buffer as ArrayBuffer, out, w * h * 4);
		paint.putImageData(new ImageData(pixels, w, h), 0, 0);
		send({ type: 'drew', took: performance.now() - from });
	};
}

// All of them have to be up, and the first one knows how fast this machine is.
function gather(ports: MessagePort[]) {
	return Promise.all(
		ports.map(
			(port) =>
				new Promise<number>((resolve, reject) => {
					port.onmessage = ({ data }: MessageEvent<FromBand>) => {
						if (data.type === 'fit') resolve(data.each);
						else if (data.type === 'failed') reject(data.why);
					};
				})
		)
	).then(([each]) => each);
}

self.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
	if (data.type === 'start') {
		try {
			canvas = data.canvas;
			still = data.still;
			paint = canvas.getContext('2d', { alpha: data.part === 'vein' })!;
			if (data.part === 'heart') await heart(data.module, data.w, data.h);
			else {
				let full: [number, number] = [data.w, data.h];
				// The page can change its size while the bands start.
				listen = (m) => {
					if (m.type === 'size') full = [m.w, m.h];
				};
				const each = await gather(data.ports);
				(data.part === 'ink' ? ink : vein)(data.ports, full, each);
			}
			send({ type: 'ready' });
		} catch (error) {
			send({ type: 'failed', why: String(error) });
		}
		return;
	}
	if (data.type === 'run') {
		running = data.on;
		gap = data.gap ?? 0;
		last = 0;
		if (!running) rest();
	} else listen(data);
	if (running) book();
};
