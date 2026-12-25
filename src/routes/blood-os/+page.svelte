<script lang="ts">
	import { onMount } from 'svelte';
	import Seo from '$lib/Seo.svelte';
	import Apps from '$lib/blood/Apps.svelte';
	import Bar from '$lib/blood/Bar.svelte';
	import Boot from '$lib/blood/Boot.svelte';
	import End from '$lib/blood/End.svelte';
	import Film from '$lib/blood/Film.svelte';
	import Prompt from '$lib/blood/Prompt.svelte';
	import Vitals from '$lib/blood/Vitals.svelte';
	import type { FromWorker, Part } from '$lib/blood/messages';
	import { Stage, load } from '$lib/blood/stage';
	import '$lib/blood/blood.css';

	let inkCanvas: HTMLCanvasElement;
	let veinCanvas: HTMLCanvasElement;
	let heartCanvas = $state<HTMLCanvasElement>();
	let vitals: Vitals;

	let ready = $state(false);
	let failed = $state(false);
	let rate = $state(0);
	let costs = $state({ ink: 0, vein: 0, heart: 0 });
	let pulse = $state(66);
	let section = $state('');
	let hero = $state(1);
	let dim = $state(0);

	let ink: Stage | undefined;
	let vein: Stage | undefined;
	let heart: Stage | undefined;
	let word = 'blood os';
	let ended = false;

	const between = (v: number, low: number, high: number) => Math.min(Math.max(v, low), high);

	function show() {
		const shown = (ended ? 'bled out' : word).toUpperCase();
		const tall = innerHeight > innerWidth;
		ink?.send({ type: 'spell', word: tall ? shown.replaceAll(' ', '\n') : shown });
	}
	function spell(next: string) {
		word = next;
		show();
	}

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let drawn = 0;
		let lastY = scrollY;
		let queued = false;
		let gone = false;
		let open = -1;

		const place = (id: string) => document.getElementById(id)!.getBoundingClientRect();
		const beating = heartCanvas!;
		function look() {
			queued = false;
			const high = innerHeight;
			const y = scrollY;
			const into = between((y - high * 0.12) / (high * 1.1), 0, 1);
			const out = between((place('end').bottom - high * 1.05) / (high * 0.95), 0, 1);
			const next = Math.min(into, out);
			hero = 1 - between(y / (high * 0.35), 0, 1);
			dim = 0.62 * between(1 - place('film').top / high, 0, 1) * between(out * 1.6, 0, 1);
			const passed = ['run', 'vitals', 'apps', 'film'];
			section = passed.find((id) => place(id).top < high * 0.5) ?? '';

			const late = out < 1 && into >= 1;
			if (late !== ended) {
				ended = late;
				show();
			}
			if (next !== open) {
				open = next;
				vein?.send({ type: 'open', open });
			}
			const awake = !document.hidden;
			ink?.run(awake && open < 1);
			vein?.run(awake && open > 0, dim > 0.4 ? 32 : 0);
			const box = beating.getBoundingClientRect();
			heart?.run(awake && box.bottom > 0 && box.top < high);
		}
		function scrolled() {
			vein?.send({ type: 'rush', by: Math.min(Math.abs(scrollY - lastY) / 260, 1.2) });
			lastY = scrollY;
			if (!queued) {
				queued = true;
				requestAnimationFrame(look);
			}
		}

		const loose = (e: PointerEvent) =>
			!(e.target as HTMLElement).closest('a, button, input, video, form, .window');
		function moved(e: PointerEvent) {
			vein?.send({
				type: 'eye',
				x: (e.clientX / innerWidth) * 2 - 1,
				y: (e.clientY / innerHeight) * 2 - 1
			});
			if (open < 1)
				ink?.send({
					type: 'touch',
					x: e.clientX * dense,
					y: e.clientY * dense,
					holds: e.buttons > 0 && loose(e)
				});
		}
		function pressed(e: PointerEvent) {
			if (!loose(e)) return;
			// A stage that is not running keeps its calls and would play them all when it wakes.
			if (open < 1)
				ink?.send({ type: 'splash', x: e.clientX * dense, y: e.clientY * dense, force: 26 });
			if (open > 0) vein?.send({ type: 'jump' });
		}
		const released = (e: PointerEvent) =>
			ink?.send({ type: 'touch', x: e.clientX * dense, y: e.clientY * dense, holds: false });
		const left = () => ink?.send({ type: 'touch', x: -1, y: -1, holds: false });

		const dense = Math.min(devicePixelRatio, 2);
		let [wide, high] = [innerWidth, innerHeight];
		let later: ReturnType<typeof setTimeout>;
		function resized() {
			clearTimeout(later);
			later = setTimeout(() => {
				// A phone hides its address bar while scrolling, which is no reason to start over.
				if (innerWidth === wide && Math.abs(innerHeight - high) < 160) return;
				[wide, high] = [innerWidth, innerHeight];
				for (const [stage, el] of [
					[ink, inkCanvas],
					[vein, veinCanvas]
				] as const)
					stage?.send({
						type: 'size',
						w: Math.round(el.clientWidth * dense),
						h: Math.round(el.clientHeight * dense)
					});
				show();
				look();
			}, 250);
		}

		const heard = (part: Part) => (m: FromWorker) => {
			if (m.type === 'failed') {
				console.error('blood os:', part, m.why);
				if (part !== 'heart') failed = true;
			} else if (m.type === 'ready') {
				if (part === 'ink') {
					ready = true;
					setTimeout(show, still ? 0 : 900);
				}
				// On a page reloaded halfway down, the artery missed how far it is open.
				if (part === 'vein') open = -1;
				look();
			} else {
				costs[part] = costs[part] ? costs[part] * 0.92 + m.took * 0.08 : m.took;
				const front = open < 1 ? 'ink' : 'vein';
				if (part === front) drawn++;
				if (part === 'heart') vitals.mark(m.took + costs.vein);
			}
		};

		(async () => {
			try {
				if (!('transferControlToOffscreen' in HTMLCanvasElement.prototype))
					throw new Error('no OffscreenCanvas');
				const [module, font] = await Promise.all([
					load(),
					fetch('/blood/anton.ttf').then((r) => r.arrayBuffer())
				]);
				if (gone) return;
				ink = new Stage('ink', inkCanvas, module, still, heard('ink'), font);
				vein = new Stage('vein', veinCanvas, module, still, heard('vein'));
				heart = new Stage('heart', beating, module, still, heard('heart'));
			} catch (error) {
				console.error('blood os:', error);
				failed = true;
			}
		})();

		const tick = setInterval(() => {
			rate = drawn;
			drawn = 0;
			const bpm = 62 + between((costs.vein + costs.heart) / 33, 0, 1) * 90;
			pulse = Math.round(bpm);
			heart?.send({ type: 'pace', pace: bpm / 60 });
		}, 1000);

		addEventListener('scroll', scrolled, { passive: true });
		addEventListener('resize', resized, { passive: true });
		addEventListener('pointermove', moved, { passive: true });
		addEventListener('pointerdown', pressed, { passive: true });
		addEventListener('pointerup', released, { passive: true });
		addEventListener('pointercancel', left, { passive: true });
		document.addEventListener('pointerleave', left);
		document.addEventListener('visibilitychange', look);
		look();
		return () => {
			gone = true;
			clearInterval(tick);
			clearTimeout(later);
			removeEventListener('scroll', scrolled);
			removeEventListener('resize', resized);
			removeEventListener('pointermove', moved);
			removeEventListener('pointerdown', pressed);
			removeEventListener('pointerup', released);
			removeEventListener('pointercancel', left);
			document.removeEventListener('pointerleave', left);
			document.removeEventListener('visibilitychange', look);
			ink?.close();
			vein?.close();
			heart?.close();
		};
	});
</script>

<svelte:head>
	<link
		rel="preload"
		href="/blood/openmono.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
	<noscript
		><style>
			.blood .plain {
				opacity: 1 !important;
			}
		</style></noscript
	>
</svelte:head>

<Seo
	title="Blood OS · Khaled Ferjani"
	description="A desktop operating system written from scratch in Blood, from the boot sector to the web browser. Its own liquid and artery run live on this page."
	path="/blood-os"
	image="/blood/og.png"
	type="website"
/>

<div class="blood" class:failed>
	<canvas bind:this={inkCanvas} class="sky" class:on={ready} aria-hidden="true"></canvas>
	<canvas bind:this={veinCanvas} class="sky vein" class:on={ready} aria-hidden="true"></canvas>
	<div class="shade" style="opacity: {dim}" aria-hidden="true"></div>

	<Bar {section} {rate} />

	<section class="hero">
		<h1 class="plain">Blood OS</h1>
		<div class="front" style="opacity: {hero}; visibility: {hero > 0 ? 'visible' : 'hidden'}">
			<p class="lead">
				A desktop operating system, written from scratch in
				<a href="https://blood-lang.org">Blood</a>.
			</p>
			{#if !failed}<Prompt {spell} />{/if}
		</div>
	</section>

	<section class="inside">
		<div>
			<h2>You are inside the wallpaper</h2>
			<p>
				This artery is the desktop of Blood OS. The liquid, the ring you fell through and everything
				around you are drawn by the same Blood code as in the system, compiled to WebAssembly.
			</p>
			<p>Scroll to swim. Click to make the heart jump.</p>
		</div>
	</section>

	<Film />
	<Apps />
	<Vitals
		bind:this={vitals}
		bind:canvas={heartCanvas}
		{costs}
		{pulse}
		turned={(yaw, pitch) => heart?.send({ type: 'turn', yaw, pitch })}
	/>
	<Boot />
	<End />
</div>

<style>
	.sky {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100lvh;
		opacity: 0;
		transition: opacity 0.5s;
	}
	.sky.on {
		opacity: 1;
	}
	.failed .sky.vein {
		opacity: 1;
		background: url('/blood/artery.webp') center / cover;
	}
	.failed .hero {
		background: #090909;
	}
	.shade {
		position: fixed;
		inset: 0;
		height: 100lvh;
		background: #090206;
		pointer-events: none;
	}

	.hero {
		position: relative;
		height: 225svh;
	}
	.plain {
		position: absolute;
		top: 50svh;
		width: 100%;
		translate: 0 -55%;
		text-align: center;
		font-family: 'Blood Heavy', Impact, sans-serif;
		font-size: 22vw;
		line-height: 1;
		text-transform: uppercase;
		color: #a5142b;
		opacity: 0;
		pointer-events: none;
	}
	.failed .plain {
		opacity: 1;
	}
	.front {
		position: fixed;
		inset: auto 0 7svh;
		z-index: 5;
		display: grid;
		justify-items: center;
		gap: 1.6rem;
		padding: 0 1.2rem;
		text-align: center;
	}
	.lead {
		font-size: clamp(1rem, 1.5vw, 1.25rem);
		color: #f0f0f0;
	}
	.lead a {
		color: #f46876;
		text-decoration: underline;
		text-underline-offset: 0.25em;
	}

	.inside {
		position: relative;
		display: grid;
		min-height: 130svh;
		align-items: center;
		padding: 0 clamp(1.2rem, 7vw, 8rem);
		pointer-events: none;
	}
	.inside div {
		max-width: 46rem;
	}
	.inside :is(h2, p) {
		text-shadow:
			0 0 24px #090206,
			0 2px 6px #090206;
	}
	.inside p {
		max-width: 38rem;
		margin-top: 1.4rem;
		font-size: 1.1rem;
		color: #f0f0f0;
	}
</style>
