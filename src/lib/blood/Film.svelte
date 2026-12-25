<script lang="ts">
	import Window from './Window.svelte';

	let film: HTMLVideoElement;
	let playing = $state(false);

	function play() {
		playing = true;
		film.play();
		window.umami?.track('blood-os-film');
	}
</script>

<section id="film" class="film">
	<Window title="film">
		<div class="screen">
			<video
				bind:this={film}
				poster="/blood/desktop.webp"
				preload="none"
				playsinline
				controls={playing}
				onplay={() => (playing = true)}
			>
				<source src="/blood/film.webm" type="video/webm; codecs=av01.0.09M.10" />
				<source src="/blood/film.mp4" type="video/mp4" />
				<track kind="captions" src="/blood/film.vtt" srclang="en" label="English" />
			</video>
			{#if !playing}
				<button onclick={play} aria-label="Play the film, 54 seconds, with sound">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z" /></svg>
				</button>
			{/if}
		</div>
	</Window>
	<p class="note">54 seconds, filmed inside the system. Turn the sound on.</p>
</section>

<style>
	.film {
		position: relative;
		width: min(76rem, 94vw, (100svh - 9rem) * 16 / 9);
		margin: 0 auto;
		scroll-margin-top: 4rem;
	}
	.screen {
		position: relative;
	}
	.screen video {
		display: block;
		aspect-ratio: 16 / 9;
		width: 100%;
		background: #090909;
	}
	.screen button {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: rgb(9 2 6 / 0.35);
		cursor: pointer;
		transition: background 0.2s;
	}
	.screen button:hover {
		background: rgb(9 2 6 / 0.1);
	}
	.screen svg {
		width: clamp(4rem, 8vw, 6.5rem);
		border-radius: 50%;
		background: radial-gradient(circle at 34% 26%, #ff8d99 0, #dc1f3a 24%, #7d0f20 78%, #a5142b);
		padding: 1.2em;
		fill: #fff;
		filter: drop-shadow(0 12px 30px rgb(0 0 0 / 0.7));
		transition: scale 0.2s;
	}
	.screen button:hover svg {
		scale: 1.08;
	}
	.note {
		margin-top: 1rem;
		font-size: 0.9rem;
		color: #d8d8d8;
	}
</style>
