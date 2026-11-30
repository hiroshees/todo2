import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages ではサブパス（/todo2/）で配信されるため、アセットを相対パスで参照する
  base: './',
  plugins: [tailwindcss()],
});
