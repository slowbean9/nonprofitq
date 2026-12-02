import { defineConfig } from 'astro/config';

// GitHub Pages 배포 시 워크플로가 ASTRO_SITE / ASTRO_BASE 를 주입한다. 로컬에서는 비어 있음.
export default defineConfig({
  output: 'static',
  site: process.env.ASTRO_SITE,
  base: process.env.ASTRO_BASE,
});
