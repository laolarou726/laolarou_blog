import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'laolarou-blog',
    compatibilityDate: '2026-12-13',
    compatibilityFlags: ['global_fetch_strictly_public'],
    assets: {
      notFoundHandling: '404-page',
    },
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
  },
});
