/** What `web/` of Blood OS exports. A picture may be drawn in parts: `top` is the first row of one. */
export type Exports = {
	memory: WebAssembly.Memory;
	__wasm_call_ctors?: () => void;
	blood_alloc(bytes: number, align: number): number;
	blood_free(at: number, bytes: number): void;
	ink_open(w: number, h: number, font: number, length: number): bigint;
	ink_close(at: bigint): void;
	ink_size(at: bigint, w: number, h: number): void;
	ink_spell(at: bigint, word: number, length: number): void;
	ink_touch(at: bigint, x: number, y: number, holds: number): void;
	ink_splash(at: bigint, x: number, y: number, force: number): void;
	ink_step(at: bigint): void;
	ink_show(at: bigint, top: number, out: number, length: number): void;
	vein_open(w: number, h: number): bigint;
	vein_close(at: bigint): void;
	vein_size(at: bigint, w: number, h: number): void;
	vein_drift(at: bigint, now: number, x: number, y: number, rush: number): void;
	vein_jump(at: bigint): void;
	vein_show(at: bigint, open: number, turn: number, top: number, out: number, length: number): void;
	heart_open(w: number, h: number, fine: number): bigint;
	heart_show(
		at: bigint,
		beat: number,
		yaw: number,
		pitch: number,
		out: number,
		length: number
	): void;
};

export async function open(module: WebAssembly.Module) {
	const instance = await WebAssembly.instantiate(module, {});
	const blood = instance.exports as unknown as Exports;
	blood.__wasm_call_ctors?.();
	return blood;
}
