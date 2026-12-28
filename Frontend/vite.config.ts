import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import net from 'net';
import path from 'path';
import {defineConfig} from 'vite';

function isTcpPortOpen(host: string, port: number, timeoutMs = 350): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({host, port});
    const finish = (ok: boolean) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

async function resolveMinioTarget(): Promise<string> {
  if (process.env.VITE_MINIO_TARGET) {
    return process.env.VITE_MINIO_TARGET;
  }
  const primaryReachable = await isTcpPortOpen('10.23.92.83', 9000);
  return primaryReachable ? 'http://10.23.92.83:9000' : 'http://localhost:9000';
}

function patchHtml2CanvasPlugin() {
  return {
    name: 'patch-html2canvas',
    async buildStart() {
      try {
        await import('./patch-html2canvas.js');
      } catch {}
    },
    async configureServer() {
      try {
        await import('./patch-html2canvas.js');
      } catch {}
    }
  };
}

export default defineConfig(async () => {
  const minioTarget = await resolveMinioTarget();
  return {
    plugins: [react(), tailwindcss(), patchHtml2CanvasPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 5173,
      host: true,
      allowedHosts: true as const,
      proxy: {
        // Proxy 5S Central Backend API (port 8009) — MUST be before generic /api/v1
        '/api/v1/five-s': {
          target: process.env.VITE_FIVE_S_API_TARGET || 'http://127.0.0.1:8009',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        // Proxy NCM Backend API (port 8007) — MUST be before generic /api/v1
        '/api/v1/ncm': {
          target: process.env.VITE_NCM_API_TARGET || 'http://127.0.0.1:8007',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        // Proxy Checklist/DWM Backend API (port 8002) — MUST be before generic /api/v1
        '/api/v1/checklist': {
          target: 'http://127.0.0.1:8002',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        // Proxy MPS Backend API (port 8001)
        '/api/mps': {
          target: 'http://127.0.0.1:8001',
          changeOrigin: true,
          secure: false,
          rewrite: (path: string) => path.replace(/^\/api\/mps/, '/api'),
        },
        // Proxy SFC Django REST API & media endpoints (port 8000)
        '/api/v1': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
          secure: false,
          // Rewrite cookie domain so Set-Cookie reaches the browser correctly
          cookieDomainRewrite: 'localhost',
        },
        '/media': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
          secure: false,
        },
        // Proxy MinIO S3 object storage (tries 10.23.92.83:9000 first, then localhost:9000)
        '/kaizenimages': {
          target: minioTarget,
          changeOrigin: true,
          secure: false,
        },
        // Proxy Red Flag Backend API (Port 8003 or custom target)
        '/api/redflags': {
          target: process.env.VITE_REDFLAG_API_TARGET || 'http://127.0.0.1:8003',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        // Proxy Safety Backend API (Port 8004 or custom target)
        '/api/safety': {
          target: process.env.VITE_SAFETY_API_TARGET || 'http://127.0.0.1:8004',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        '/api/safetyincidents': {
          target: process.env.VITE_SAFETY_API_TARGET || 'http://127.0.0.1:8004',
          changeOrigin: true,
          secure: false,
          cookieDomainRewrite: 'localhost',
        },
        // Proxy Daily MD Report Backend API (port 8008)
        '/api/daily-md': {
          target: process.env.VITE_DAILY_MD_API_TARGET || 'http://127.0.0.1:8008',
          changeOrigin: true,
          secure: false,
          rewrite: (path: string) => path.replace(/^\/api\/daily-md/, '/api'),
        },
        // Proxy local Express mock routes (fivesaudits, etc.)
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          secure: false,
        },
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
