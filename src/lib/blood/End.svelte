<script lang="ts">
	import { REPO } from './repo';
</script>

<section class="end" id="end">
	<footer>
		<button class="key" onclick={() => scrollTo({ top: 0, behavior: 'smooth' })}>reboot</button>
		<p>
			<a href={REPO}>source</a> <a href="{REPO}/releases/latest">release</a>
			<a href="https://blood-lang.org">blood-lang.org</a> <a href="/">ferjani.dev</a>
		</p>
		<p class="small">
			By Khaled Ferjani. The liquid is modelled on the one at blood-lang.org. Set in
			<a href="/blood/Anton-OFL.txt">Anton</a> and <a href="/blood/OpenMono-OFL.txt">OpenMono</a>.
		</p>
	</footer>
</section>

<style>
	.end {
		position: relative;
		display: grid;
		height: 260svh;
		align-items: end;
	}
	footer {
		display: grid;
		justify-items: center;
		gap: 1.1rem;
		padding: 0 1.2rem 7svh;
		text-align: center;
	}
	footer p {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0 1.6rem;
	}
	footer .small {
		display: block;
		max-width: 44rem;
		font-size: 0.82rem;
		color: #8c8888;
	}
	footer a {
		text-decoration: underline;
		text-decoration-color: #7d1a2a;
		text-underline-offset: 0.25em;
	}
	footer a:hover {
		color: #f46876;
	}

	@media (max-width: 48rem) {
		footer {
			gap: 0.6rem;
			padding-bottom: 2svh;
		}
		footer .small {
			font-size: 0.75rem;
		}
	}
</style>
