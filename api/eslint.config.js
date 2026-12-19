import globals from 'globals';

export default [{
  files: ['**/*.js'],
  languageOptions: { globals: globals.node },
  rules: {
    'no-constant-binary-expression': 'error',
    'no-dupe-args': 'error',
    'no-dupe-keys': 'error',
    'no-undef': 'error',
    'no-unreachable': 'error',
    'no-unsafe-finally': 'error',
    'valid-typeof': 'error',
  },
}];
