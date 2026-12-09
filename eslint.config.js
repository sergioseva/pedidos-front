// @ts-check
// Configuracion "flat" de ESLint 9 (reemplaza a .eslintrc.json). Mismas reglas que antes.
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config(
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.recommended,
      ...angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      'quotes': ['warn', 'single', { allowTemplateLiterals: true }],
      'semi': ['warn', 'always'],
      'max-len': ['warn', { code: 140 }],
      'eqeqeq': ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'warn',
      'no-var': 'error',
      'no-debugger': 'error',
      'no-eval': 'error',
      'no-bitwise': 'warn',
      'no-useless-escape': 'warn',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
      // ban-types ya no existe en typescript-eslint 8: estas tres la reemplazan.
      '@typescript-eslint/no-unsafe-function-type': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-inferrable-types': 'warn',
      '@typescript-eslint/no-array-constructor': 'warn',
      '@typescript-eslint/no-this-alias': 'warn',
      '@angular-eslint/no-empty-lifecycle-method': 'off',
      // La app usa NgModule, inyeccion por constructor y deteccion de cambios Eager a proposito:
      // son los comportamientos de siempre, que la migracion a 22 conservo.
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-inject': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'off',
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }],
      '@angular-eslint/directive-selector': ['warn', { type: 'attribute', prefix: 'app', style: 'camelCase' }],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended],
    rules: {
      // *ngIf/*ngFor siguen soportados; pasar a @if/@for va en un cambio aparte.
      '@angular-eslint/template/prefer-control-flow': 'off',
    },
  },
);
