import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { myrteLocalFeedbackPlugin } from './local-feedback-plugin.mjs';

export default defineConfig({
  plugins: [react(), myrteLocalFeedbackPlugin()],
});
