import js from '@eslint/js';
import security from 'eslint-plugin-security';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['dist/', 'coverage/', 'node_modules/', 'src-tauri/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  security.configs.recommended,
];
