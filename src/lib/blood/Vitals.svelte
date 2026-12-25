<script lang="ts">
	import Window from './Window.svelte';

	let {
		canvas = $bindable(),
		costs,
		pulse,
		turned
	}: {
		canvas?: HTMLCanvasElement;
		costs: { ink: number; vein: number; heart: number };
		pulse: number;
		turned: (yaw: number, pitch: number) => void;
	} = $props();

	let plot: HTMLCanvasElement;
	let [yaw, pitch] = [0.35, 0.06];
	let grabbed: { x: number; y: number } | undefined;
	const trace: number[] = [];

	export function mark(took: number) {
		trace.push(took);
		if (trace.length > 160) trace.shift();
		const dense = Math.min(devicePixelRatio, 2);
		const sketch = plot.getContext('2d')!;
		const [w, h] = [
			(plot.width = plot.clientWidth * dense),
			(plot.height = plot.clientHeight * dense)
		];
		const fill = sketch.createLinearGradient(0, 0, 0, h);
		fill.addColorStop(0, '#dc1f3a');
		fill.addColorStop(1, '#2a0a10');
		sketch.fillStyle = fill;
		sketch.beginPath();
		sketch.moveTo(0, h);
		trace.forEach((t, i) => sketch.lineTo((i / 159) * w, h - Math.min(t / 33, 1) * h));
		sketch.lineTo(((trace.length - 1) / 159) * w, h);
		sketch.fill();
		sketch.fillStyle = '#5a5454';
		sketch.fillRect(0, h - (16.7 / 33) * h, w, 1);
	}

	function turn(x: number, y: number) {
		yaw += x;
		pitch = Math.min(Math.max(pitch + y, -1.2), 1.2);
		turned(yaw, pitch);
	}
	function grab(e: PointerEvent) {
		grabbed = { x: e.clientX, y: e.clientY };
		canvas?.setPointerCapture(e.pointerId);
	}
	function drag(e: PointerEvent) {
		if (!grabbed) return;
		turn((e.clientX - grabbed.x) * 0.01, (e.clientY - grabbed.y) * 0.008);
		grabbed = { x: e.clientX, y: e.clientY };
	}
	function lean(e: KeyboardEvent) {
		const by = {
			ArrowLeft: [-0.2, 0],
			ArrowRight: [0.2, 0],
			ArrowUp: [0, -0.15],
			ArrowDown: [0, 0.15]
		}[e.key];
		if (!by) return;
		e.preventDefault();
		turn(by[0], by[1]);
	}
</script>

<section id="vitals" class="vitals">
	<Window title="vitals">
		<div class="panes">
			<div class="beat">
				<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role -->
				<canvas
					bind:this={canvas}
					role="application"
					aria-label="A beating heart in 3D. Drag it, or use the arrow keys, to turn it."
					tabindex="0"
					onpointerdown={grab}
					onpointermove={drag}
					onpointerup={() => (grabbed = undefined)}
					onpointercancel={() => (grabbed = undefined)}
					onkeydown={lean}
				></canvas>
				<p><b>{pulse}</b> bpm</p>
			</div>
			<div class="figures">
				<dl>
					<div>
						<dt>the liquid</dt>
						<dd>{costs.ink.toFixed(1)}<small>ms</small></dd>
					</div>
					<div>
						<dt>the artery</dt>
						<dd>{costs.vein.toFixed(1)}<small>ms</small></dd>
					</div>
					<div>
						<dt>the heart</dt>
						<dd>{costs.heart.toFixed(1)}<small>ms</small></dd>
					</div>
				</dl>
				<canvas bind:this={plot} class="plot" aria-hidden="true"></canvas>
				<p>
					Your processor, drawing one frame of each. The heart beats faster when it has more to do,
					as it does in the system. Drag it to turn it.
				</p>
			</div>
		</div>
	</Window>
</section>

<style>
	.vitals {
		position: relative;
		width: min(68rem, 94vw);
		margin: 24svh auto 0;
		scroll-margin-top: 14svh;
	}
	.panes {
		display: grid;
		grid-template-columns: 5fr 7fr;
		background: #090909;
	}
	.beat {
		position: relative;
		border-right: 1px solid #2b2b2b;
	}
	.beat canvas {
		display: block;
		aspect-ratio: 5 / 6;
		width: 100%;
		object-fit: contain;
		cursor: grab;
		touch-action: pan-y;
	}
	.beat canvas:active {
		cursor: grabbing;
	}
	.beat p {
		position: absolute;
		bottom: 0.7rem;
		left: 1.1rem;
		color: #8c8888;
		pointer-events: none;
	}
	.beat b,
	dd {
		font-family: 'Blood Heavy', Impact, sans-serif;
		font-weight: 400;
		font-variant-numeric: tabular-nums;
		color: #f0f0f0;
	}
	.beat b {
		font-size: 2.6rem;
	}
	.figures {
		display: flex;
		flex-direction: column;
		gap: 1.4rem;
		background: #141414;
		padding: 1.5rem;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
	}
	.figures dl > div {
		display: flex;
		flex-direction: column-reverse;
	}
	dt {
		font-size: 0.82rem;
		color: #8c8888;
	}
	dd {
		font-size: clamp(2rem, 4.4vw, 3.4rem);
		line-height: 1.15;
	}
	dd small {
		margin-left: 0.4ch;
		font-family: 'Blood Mono', monospace;
		font-size: 0.85rem;
		color: #8c8888;
	}
	.plot {
		min-height: 9rem;
		width: 100%;
		flex: 1;
		border: 1px solid #2b2b2b;
	}
	.figures p {
		font-size: 0.92rem;
	}

	@media (max-width: 48rem) {
		.panes {
			grid-template-columns: 1fr;
		}
		.beat {
			border-right: 0;
			border-bottom: 1px solid #2b2b2b;
		}
		.beat canvas {
			aspect-ratio: 1;
		}
	}
</style>
