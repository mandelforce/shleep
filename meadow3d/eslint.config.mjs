// only what breaks the game: names that do not exist, and the like
import globals from 'globals';
export default [
  { ignores: ['vendor/', 'dist/', 'tools/', 'level/deep/story.js', 'level/dev/ink.js'] },
  {
    files: ['**/*.js'],
    languageOptions: { globals: globals.browser },
    rules: { 'no-undef': 'error', 'no-dupe-keys': 'error', 'no-dupe-class-members': 'error', 'no-const-assign': 'error', 'no-import-assign': 'error' },
  },
];
