import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	kit: {
		adapter: adapter({
			fallback: '404.html',
		}),
		// Hash-based CSP: SvelteKit hashes its own inline hydration scripts, so
		// script-src stays 'self' without 'unsafe-inline'. Defense-in-depth for
		// the preview render (DOMPurify is the primary XSS control).
		// https: covers avatars, BYOK AI providers, and remote images fetched
		// during rich paste. frame-ancestors can't live in a meta tag — set via
		// host headers later.
		csp: {
			mode: 'hash',
			directives: {
				'default-src': ['self'],
				'script-src': ['self'],
				'style-src': ['self', 'unsafe-inline'],
				'img-src': ['self', 'data:', 'https:'],
				'font-src': ['self', 'data:'],
				'connect-src': ['self', 'https:'],
				'object-src': ['none'],
				'base-uri': ['self'],
			},
		},
	},
};

export default config;
