import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts', 'packages/**/src/**/*.test.ts', 'apps/**/src/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
  },
  resolve: {
    alias: {
      '@alcamist/shared/server': path.resolve(__dirname, 'packages/shared/src/server/index.ts'),
      '@alcamist/shared/money': path.resolve(__dirname, 'packages/shared/src/money.ts'),
      '@alcamist/shared/constants': path.resolve(__dirname, 'packages/shared/src/constants.ts'),
      '@alcamist/shared/order-status': path.resolve(__dirname, 'packages/shared/src/order-status.ts'),
      '@alcamist/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
      '@': path.resolve(__dirname, 'apps/storefront/src'),
    },
  },
});
