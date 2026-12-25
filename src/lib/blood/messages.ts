export type Part = 'ink' | 'vein' | 'heart';

/** Places and sizes are in device pixels, at most two per CSS pixel. The eye goes from -1 to 1 both ways. */
export type ToWorker =
	| {
			type: 'start';
			part: Part;
			module: WebAssembly.Module;
			canvas: OffscreenCanvas;
			/** One per band worker, none for the heart. */
			ports: MessagePort[];
			w: number;
			h: number;
			/** Draws only when something changes, for people who asked for less motion. */
			still: boolean;
	  }
	| { type: 'run'; on: boolean; gap?: number }
	| { type: 'size'; w: number; h: number }
	| { type: 'spell'; word: string }
	| { type: 'touch'; x: number; y: number; holds: boolean }
	| { type: 'splash'; x: number; y: number; force: number }
	| { type: 'open'; open: number }
	| { type: 'rush'; by: number }
	| { type: 'eye'; x: number; y: number }
	| { type: 'jump' }
	| { type: 'turn'; yaw: number; pitch: number }
	| { type: 'pace'; pace: number };

export type FromWorker =
	| { type: 'ready' }
	| { type: 'drew'; took: number }
	| { type: 'failed'; why: string };

/** Places are in pixels of the picture, which can be smaller than the canvas on the page. */
export type Call =
	| ['spell', string]
	| ['step', number]
	| ['touch', number, number, number]
	| ['splash', number, number, number]
	| ['drift', number, number, number, number]
	| ['jump'];

/** `pixels` is the buffer of an old picture, to draw over. */
export type Job = {
	size?: [number, number];
	calls: Call[];
	top: number;
	rows: number;
	open: number;
	turn: number;
	pixels?: ArrayBuffer;
};

export type ToBand = {
	port: MessagePort;
	module: WebAssembly.Module;
	part: 'ink' | 'vein';
	font?: ArrayBuffer;
	/** Measures how fast this machine is before anything else. */
	probes: boolean;
};

export type FromBand =
	| { type: 'fit'; each: number }
	| { type: 'band'; pixels: ArrayBuffer; took: number }
	| { type: 'failed'; why: string };
