import BloodWorker from './worker?worker';
import BandWorker from './band?worker';
import type { FromWorker, Part, ToBand, ToWorker } from './messages';

/** Leaves some cores for the page and for everything else that runs. */
const BANDS = () => Math.min(Math.max((navigator.hardwareConcurrency || 4) >> 1, 2), 8);

export class Stage {
	private worker: Worker;
	private bands: Worker[] = [];
	private on = false;
	private gap = 0;

	constructor(
		part: Part,
		canvas: HTMLCanvasElement,
		module: WebAssembly.Module,
		still: boolean,
		heard: (message: FromWorker) => void,
		font?: ArrayBuffer
	) {
		this.worker = new BloodWorker();
		this.worker.onmessage = ({ data }: MessageEvent<FromWorker>) => heard(data);
		this.worker.onerror = () => heard({ type: 'failed', why: 'worker' });
		const offscreen = canvas.transferControlToOffscreen();
		const dense = Math.min(devicePixelRatio, 2);
		const ports: MessagePort[] = [];
		if (part !== 'heart')
			for (let i = 0; i < BANDS(); i++) {
				const { port1, port2 } = new MessageChannel();
				const band = new BandWorker();
				band.onerror = this.worker.onerror;
				const start: ToBand = { port: port2, module, part, font, probes: i === 0 };
				band.postMessage(start, [port2]);
				this.bands.push(band);
				ports.push(port1);
			}
		const start: ToWorker = {
			type: 'start',
			part,
			module,
			canvas: offscreen,
			ports,
			w: Math.round(canvas.clientWidth * dense),
			h: Math.round(canvas.clientHeight * dense),
			still
		};
		this.worker.postMessage(start, [offscreen, ...ports]);
	}

	send(message: ToWorker) {
		this.worker.postMessage(message);
	}

	/** Draws at most once every `gap` milliseconds. */
	run(on: boolean, gap = 0) {
		if (on === this.on && gap === this.gap) return;
		this.on = on;
		this.gap = gap;
		this.send({ type: 'run', on, gap });
	}

	close() {
		this.worker.terminate();
		for (const band of this.bands) band.terminate();
	}
}

export async function load(): Promise<WebAssembly.Module> {
	const reply = await fetch('/blood/blood.wasm');
	if (!reply.ok) throw new Error(`blood.wasm: ${reply.status}`);
	return WebAssembly.compile(await reply.arrayBuffer());
}

/** Counts from the new moon of 6 January 2000. */
export function moon(now = Date.now()) {
	const age = (((now - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588) / 29.530588;
	const names = ['new', 'waxing', 'half', 'waxing', 'full', 'waning', 'half', 'waning'];
	return `${names[Math.round(age * 8) % 8]} moon`;
}
