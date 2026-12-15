import type { StorybookConfig } from '@storybook/react-vite';
import { resolve } from 'node:path';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.stories.tsx'],
  staticDirs: [{ from: '../public/images', to: '/images' }],
  viteFinal: async config => ({
    ...config,
    esbuild: { jsx: "automatic" },
    resolve: { ...config.resolve, alias: { '@': resolve('src') } },
  }),
};
export default config;
