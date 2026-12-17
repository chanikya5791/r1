import {defineConfig} from 'vite';
const proxy = {
  '/api/users': {target:process.env.USERS_API_URL ?? 'http://127.0.0.1:3001', rewrite: p => p.replace(/^\/api\/users/, '')},
  '/api/catalog': {target:process.env.CATALOG_API_URL ?? 'http://127.0.0.1:3003', rewrite: p => p.replace(/^\/api\/catalog/, '')},
  '/api/orders': {target:process.env.ORDERS_API_URL ?? 'http://127.0.0.1:3002', rewrite: p => p.replace(/^\/api\/orders/, '')},
};
export default defineConfig({server:{port:5173,strictPort:true,proxy}, preview:{proxy}});
