<script lang="ts">
	import Window from './Window.svelte';

	const apps = [
		{
			name: 'windows',
			text: 'Tile them, switch between them, clear the desktop. After a restart they are back where you left them.'
		},
		{
			name: 'music',
			text: 'MP3 and WAV. The liquid moves to the sound, and so does the wallpaper.'
		},
		{
			name: 'browser',
			text: 'https, pictures, forms, cookies and downloads, on its own TCP stack. This is blood-lang.org.'
		},
		{
			name: 'planner',
			text: 'Type "plan friday 9:30 call home" in the terminal and it is in the calendar.'
		},
		{ name: 'editor', text: 'Write Markdown on one side, read the page on the other.' },
		{ name: 'files', text: 'See a file before you open it, and get back what you threw away.' },
		{ name: 'dive', text: 'A game. Catch the red cells. The white ones come after you.' }
	];

	// Clips only load and run while one can see them.
	function clip(node: HTMLVideoElement) {
		const seen = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting && !matchMedia('(prefers-reduced-motion: reduce)').matches)
					node.play().catch(() => {});
				else node.pause();
			},
			{ threshold: 0.25 }
		);
		seen.observe(node);
		return { destroy: () => seen.disconnect() };
	}
</script>

<section id="apps" class="deck" aria-label="Apps">
	{#each apps as app, i (app.name)}
		<article style="--i: {i}">
			<Window title={app.name}>
				<video
					use:clip
					src="/blood/{app.name}.mp4"
					poster="/blood/{app.name}.webp"
					width="1920"
					height="1080"
					preload="none"
					muted
					loop
					playsinline
					aria-label="Blood OS: {app.name}"
				></video>
				<div class="about">
					<h3>{app.name}</h3>
					<p>{app.text}</p>
				</div>
			</Window>
		</article>
	{/each}
	<div class="rest" aria-hidden="true"></div>
</section>

<style>
	.deck {
		--bar: 1.85rem;
		position: relative;
		padding-top: 24svh;
		scroll-margin-top: -18svh;
	}
	article {
		position: sticky;
		top: calc(3.2rem + var(--i) * var(--bar));
		width: min(68rem, 94vw, (100svh - 3.2rem - 7 * var(--bar) - 5.5rem) * 16 / 9);
		margin: 0 auto 42svh;
		translate: calc((var(--i) - 3) * min(1.4rem, 0.7vw)) 0;
	}
	article video {
		display: block;
		width: 100%;
		height: auto;
		background: #090909;
	}
	.about {
		display: flex;
		align-items: center;
		gap: 1.4rem;
		border-top: 1px solid #2b2b2b;
		padding: 0.7rem 1rem;
	}
	.about h3 {
		font-family: 'Blood Heavy', Impact, sans-serif;
		font-size: 1.9rem;
		line-height: 1.2;
		text-transform: uppercase;
		color: #f0f0f0;
	}
	.about p {
		font-size: 0.92rem;
		line-height: 1.45;
	}
	.rest {
		height: 1px;
	}

	@media (max-width: 48rem) {
		.about {
			display: block;
		}
	}
</style>
