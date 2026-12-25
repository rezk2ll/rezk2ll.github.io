<script lang="ts">
	import { moon } from './stage';

	let { spell }: { spell: (word: string) => void } = $props();
	let typed = $state('');
	let answer = $state('type a word, or help');

	function enter(e: SubmitEvent) {
		e.preventDefault();
		const said = typed
			.trim()
			.toLowerCase()
			.replace(/^spell\s+/, '');
		typed = '';
		if (!said) return;
		window.umami?.track('blood-os-prompt');
		if (said === 'help') answer = 'crash, moon, drink, dive, reboot, or any word';
		else if (said === 'crash' || said === 'panic') {
			spell('bled out');
			answer = 'reboot to wake it up';
		} else if (said === 'reboot' || said === 'clear') {
			spell('blood os');
			answer = 'type a word, or help';
		} else if (said === 'moon') {
			spell(moon());
			answer = 'tonight, for real';
		} else if (said === 'drink') {
			spell('');
			answer = 'it is loose now';
		} else if (said === 'dive') {
			scrollTo({ top: innerHeight * 1.35, behavior: 'smooth' });
		} else {
			const letters = said.replace(/[^ -~]/g, '').slice(0, 14);
			if (!letters) {
				answer = 'it only knows latin letters here';
				return;
			}
			spell(letters);
			answer = 'pull it, click it, type another';
		}
	}
</script>

<form onsubmit={enter}>
	<label for="spell">/home <i>▸</i> spell</label>
	<input
		id="spell"
		bind:value={typed}
		maxlength="24"
		autocomplete="off"
		autocapitalize="none"
		spellcheck="false"
		placeholder="your name"
	/>
	<output>{answer}</output>
</form>

<style>
	form {
		display: grid;
		width: min(30rem, 100%);
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0 1ch;
		text-align: left;
	}
	label {
		white-space: nowrap;
		color: #dc1f3a;
	}
	i {
		font-style: normal;
	}
	input {
		width: 100%;
		border: 0;
		border-bottom: 1px solid #5a5454;
		background: none;
		padding: 0.55rem 0;
		color: #f0f0f0;
		caret-color: #dc1f3a;
	}
	input::placeholder {
		color: #8c8888;
	}
	input:focus {
		border-color: #dc1f3a;
		outline: none;
	}
	output {
		grid-column: 1 / -1;
		padding-top: 0.5rem;
		font-size: 0.82rem;
		color: #8c8888;
	}
</style>
