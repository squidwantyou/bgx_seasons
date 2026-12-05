import path from 'node:path';
import { defineConfig } from 'vitest/config';

/**
 * 引擎测试跑源码（不依赖 dist）；@bgx/protocol 用宿主已构建的产物。
 */
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: /^@bgx\/seasons\/(server|protocol)\/(.*)$/, replacement: path.resolve(__dirname, 'src/$1/$2.ts') },
      { find: /^@bgx\/seasons\/(server|protocol)$/, replacement: path.resolve(__dirname, 'src/$1/index.ts') },
    ],
  },
  test: {
    environment: 'node',
    include: [
      'src/server/**/*.test.ts',
      'src/protocol/**/*.test.ts',
      'src/web/**/*.test.ts',
      'src/web/**/*.test.tsx',
    ],
  },
});
