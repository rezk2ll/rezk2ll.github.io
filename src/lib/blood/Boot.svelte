<script lang="ts">
	import Window from './Window.svelte';
	import { REPO } from './repo';

	const IMAGE = `${REPO}/releases/latest/download/bloodos.zip`;
	const RUN = `unzip bloodos.zip
qemu-system-x86_64 -accel kvm -m 1G -cpu max -smp 4 \\
  -vga none -device VGA,vgamem_mb=32 \\
  -drive file=bloodos.img,format=raw,if=ide \\
  -nic user,model=e1000 -device AC97`;

	const parts = [
		['forge', 'the assembler, the boot sector and the image'],
		['kernel', 'the drivers, the desktop and the apps'],
		['vein', 'a filesystem that survives a power cut'],
		['net', 'TCP, DNS and the network card'],
		['page', 'HTML, Markdown and news feeds'],
		['draw', 'shapes, light and text'],
		['pool', 'the liquid'],
		['eye', 'PNG, JPEG, GIF, SVG and WebP'],
		['song', 'MP3 and WAV'],
		['script', 'Lua'],
		['shell', 'pipes, globs and scripts'],
		['web', 'what draws this page']
	];

	let copied = $state(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(RUN);
			copied = true;
			setTimeout(() => (copied = false), 1600);
		} catch {
			/* no clipboard here, the text can still be selected */
		}
	}
</script>

<section id="run" class="run">
	<h2>Boot it</h2>
	<p>
		You need QEMU and a processor with AVX2. It has only run in QEMU so far, so keep it off your
		real disk.
	</p>
	<div class="ways">
		<a class="key solid" href={IMAGE} data-umami-event="blood-os-download"
			>Download the disk image</a
		>
		<a class="key" href={REPO} data-umami-event="blood-os-source">Read the source</a>
	</div>
	<Window title="terminal">
		<div class="term">
			<button onclick={copy}>{copied ? 'copied' : 'copy'}</button>
			<pre><code>{RUN}</code></pre>
		</div>
	</Window>
	<Window title="terminal">
		<div class="term">
			<p><i>/blood-os ▸</i> ls</p>
			<ul>
				{#each parts as [name, what] (name)}
					<li><b>{name}/</b> <span>{what}</span></li>
				{/each}
			</ul>
		</div>
	</Window>
</section>

<style>
	.run {
		position: relative;
		display: grid;
		width: min(60rem, 94vw);
		gap: 1.6rem;
		margin: 26svh auto 0;
		scroll-margin-top: 5rem;
	}
	.run > p {
		max-width: 38rem;
	}
	.ways {
		display: flex;
		flex-wrap: wrap;
		gap: 0.9rem;
	}
	.solid {
		background: #b8142d;
	}
	.term {
		position: relative;
		background: rgb(17 13 14);
		padding: 1.1rem 1.2rem;
		font-size: 0.95rem;
	}
	.term pre,
	.term code {
		font: inherit;
	}
	.term pre {
		overflow-x: auto;
		padding-right: 4.5rem;
	}
	.term button {
		position: absolute;
		top: 0.8rem;
		right: 0.8rem;
		border: 1px solid #2b2b2b;
		background: #1c1c1c;
		padding: 0.25rem 0.7rem;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.term button:hover {
		border-color: #dc1f3a;
		color: #fff;
	}
	.term ul {
		display: grid;
		gap: 0.15rem 2rem;
		margin-top: 0.4rem;
	}
	.term li {
		display: grid;
		grid-template-columns: 9ch 1fr;
	}
	.term li b {
		font-weight: 400;
		color: #dc1f3a;
	}
	.term i {
		font-style: normal;
		color: #dc1f3a;
	}

	@media (min-width: 48rem) {
		.term ul {
			grid-template-columns: 1fr 1fr;
		}
	}
	@media (max-width: 48rem) {
		.term {
			font-size: 0.82rem;
		}
	}
</style>
