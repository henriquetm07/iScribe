import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/*
 * The iScribe web app (app/): Pages / Non-integrated Mobile Recording, full screen, served at /app/ next to
 * Storybook. Built after Storybook into storybook-static/app (npm run build-app).
 */
export default defineConfig({
  root: 'app',
  base: '/app/',
  plugins: [react()],
  build: {
    outDir: '../storybook-static/app',
    emptyOutDir: true,
  },
});
