import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
	plugins: [
		sveltekit(),
		VitePWA({
			registerType: 'autoUpdate',
			manifest: false,
			workbox: {
				globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff2}'],
				navigateFallback: '/',
			},
		}),
	],
	test: {
		include: ['tests/**/*.{test,spec}.{ts,svelte.ts}'],
		environment: 'jsdom',
		globals: true,
		setupFiles: ['tests/setup.ts'],
	},
});
