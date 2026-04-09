import { defineConfig, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!/src\/.*\.js$/.test(id)) {
          return null;
        }

        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'automatic'
        });
      }
    },
    react()
  ],
  envPrefix: ['VITE_', 'REACT_APP_'],
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx'
      }
    }
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return undefined;
          }

          if (
            id.includes('react/') ||
            id.includes('react-dom') ||
            id.includes('react-router-dom') ||
            id.includes('scheduler')
          ) {
            return 'vendor-react';
          }

          if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
            return 'vendor-charts';
          }

          if (
            id.includes('@stripe/react-stripe-js') ||
            id.includes('@stripe/stripe-js')
          ) {
            return 'vendor-stripe';
          }

          if (
            id.includes('jspdf') ||
            id.includes('jspdf-autotable') ||
            id.includes('html2canvas') ||
            id.includes('dompurify')
          ) {
            return 'vendor-pdf';
          }

          if (
            id.includes('i18next') ||
            id.includes('react-i18next') ||
            id.includes('i18next-browser-languagedetector')
          ) {
            return 'vendor-i18n';
          }

          if (id.includes('xlsx')) {
            return 'vendor-xlsx';
          }

          if (id.includes('lucide-react') || id.includes('react-icons')) {
            return 'vendor-ui';
          }

          if (id.includes('axios') || id.includes('socket.io-client')) {
            return 'vendor-network';
          }

          return 'vendor-misc';
        }
      }
    }
  },
  server: {
    port: 3000,
    strictPort: true
  },
  preview: {
    port: 3000,
    strictPort: true
  }
});
