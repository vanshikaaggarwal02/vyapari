import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig(function (_a) {
    var mode = _a.mode;
    var apiTarget = loadEnv(mode, '.', '').VITE_API_PROXY_TARGET || 'http://localhost:8000';
    return {
        plugins: [react()],
        server: { host: '0.0.0.0', proxy: { '/api': apiTarget } },
    };
});
