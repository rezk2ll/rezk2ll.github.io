<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, children }: { title: string; children: Snippet } = $props();
</script>

<div class="window">
	<div class="bar">
		<img src="/blood/drop.svg" alt="" width="10" height="13" />
		<span>{title}</span>
		<svg viewBox="0 0 34 10" width="34" height="10" aria-hidden="true">
			<path d="M0 5h9M24 .500l9 9M33 .500l-9 9" />
		</svg>
	</div>
	{@render children()}
</div>

<style>
	.window {
		overflow: hidden;
		border: 1px solid #7d1a2a;
		background: #111;
		box-shadow:
			0 0 0 1px rgb(0 0 0 / 0.6),
			0 30px 80px rgb(0 0 0 / 0.75);
	}
	.bar {
		display: flex;
		height: 1.85rem;
		align-items: center;
		gap: 0.6rem;
		border-bottom: 1px solid #2b2b2b;
		background: linear-gradient(#1f1b1c, #171415);
		padding: 0 0.8rem;
		font-size: 0.78rem;
		font-weight: 700;
		color: #d8d8d8;
	}
	.bar span {
		flex: 1;
	}
	.bar svg {
		fill: none;
		stroke: #8c8888;
		stroke-width: 1.4;
	}
</style>
