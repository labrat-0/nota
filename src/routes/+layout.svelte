<script lang="ts">
	import '../app.css';
	import { theme } from '$lib/state/theme.svelte';
	import { browser } from '$app/environment';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	$effect(() => {
		if (browser) {
			document.documentElement.classList.toggle('dark', theme.dark);
		}
	});
</script>

{@render children()}
