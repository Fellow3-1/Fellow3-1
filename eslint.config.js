import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

/* Two rule sets, one per language. The .js/.jsx block keeps the plain JS
   parser so the not-yet-migrated modules (src/data/*, Contact, CommandPalette,
   SwarmField and the Node scripts) lint exactly as before; the .ts/.tsx block
   adds the type-aware parser. Both share the React rules, so a component
   cannot pick up weaker reviews by being renamed. */
export default tseslint.config(
  {
    ignores: ['dist/**', 'docs/**', 'node_modules/**', '.agents/**', 'skills/**'],
  },
  {
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      /* Fast Refresh only works when a file exports components alone. Warn
         everywhere, then opt out where the extra export is deliberate. */
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      /* the base rule cannot parse TS parameter properties or type-only
         imports; the TypeScript-aware twin replaces it, same options. */
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    /* App.tsx exports the useReveals hook next to the tree; Contact.jsx
       exports validateDraft/deliver so the smoke tests can exercise the real
       rules. Both are deliberate and neither breaks the production build. */
    files: ['src/App.tsx', 'src/components/Contact.jsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
)
