import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'path';
import r2UploadHandler from './api/r2-upload.js';
import r2DeleteHandler from './api/r2-delete.js';

function r2DevApiPlugin(env) {
  return {
    name: 'growlix-r2-dev-api',
    configureServer(server) {
      // Populate process.env for local dev API handlers
      for (const [key, val] of Object.entries(env)) {
        if (key.startsWith('R2_') || key.startsWith('VITE_')) {
          process.env[key] = process.env[key] || val;
        }
      }

      server.middlewares.use('/api/r2-upload', (req, res) => {
        r2UploadHandler(req, res);
      });
      server.middlewares.use('/api/r2-delete', (req, res) => {
        r2DeleteHandler(req, res);
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [r2DevApiPlugin(env)],
    server: {
      port: 3000,
      open: true
    },
    build: {
      outDir: 'dist',
      sourcemap: true,
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          portfolio: resolve(__dirname, 'portfolio.html'),
          services: resolve(__dirname, 'services.html'),
          about: resolve(__dirname, 'about.html'),
          contact: resolve(__dirname, 'contact.html'),
          project: resolve(__dirname, 'project.html'),
          admin: resolve(__dirname, 'admin.html')
        }
      }
    }
  };
});
