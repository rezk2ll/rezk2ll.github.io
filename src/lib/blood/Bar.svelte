<script lang="ts">
	import { onMount } from 'svelte';
	import { REPO } from './repo';

	let { section, rate }: { section: string; rate: number } = $props();
	let clock = $state('');

	onMount(() => {
		const tell = () => (clock = new Date().toTimeString().slice(0, 5));
		tell();
		const tick = setInterval(tell, 1000);
		return () => clearInterval(tick);
	});
</script>

<header>
	<a class="home" href="/" data-umami-event="blood-os-back" aria-label="Back to ferjani.dev">
		<img src="/blood/drop.svg" alt="" width="13" height="17" /><b>blood os</b>
	</a>
	<nav aria-label="On this page">
		<a href="#film" class:here={section === 'film'}>film</a>
		<a href="#apps" class:here={section === 'apps'}>apps</a>
		<a href="#vitals" class:here={section === 'vitals'}>vitals</a>
		<a href="#run" class:here={section === 'run'}>run it</a>
	</nav>
	<a class="source" href={REPO} data-umami-event="blood-os-source">source</a>
	<span class="rate">{rate} fps</span>
	<b class="clock">{clock}</b>
</header>

<style>
	header {
		position: fixed;
		inset: 0 0 auto;
		z-index: 30;
		display: flex;
		height: 2.1rem;
		align-items: center;
		gap: 1.6rem;
		border-bottom: 1px solid #2b2b2b;
		background: rgb(12 8 9 / 0.86);
		padding: 0 0.9rem;
		font-size: 0.82rem;
	}
	header b {
		color: #f0f0f0;
	}
	header a {
		display: flex;
		height: 100%;
		align-items: center;
		border-bottom: 2px solid transparent;
		transition: color 0.15s;
	}
	header a:hover {
		color: #f46876;
	}
	header a.here {
		border-color: #dc1f3a;
		color: #f0f0f0;
	}
	.home {
		gap: 0.6rem;
	}
	nav {
		display: flex;
		height: 100%;
		flex: 1;
		gap: 1.6rem;
	}
	.rate {
		min-width: 6ch;
		text-align: right;
		color: #8c8888;
	}

	@media (max-width: 48rem) {
		header {
			gap: 1rem;
		}
		nav {
			gap: 1rem;
		}
		.clock,
		.source,
		.home b {
			display: none;
		}
	}
</style>
