import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { editorDevPlugin } from './vite-editor-plugin';

export default defineConfig({
  plugins: [react(), editorDevPlugin()],
});
