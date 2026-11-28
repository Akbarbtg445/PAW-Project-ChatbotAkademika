/** @type {import('vitest/config').UserConfig} */
module.exports = {
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup/test-setup.js'],
    include: ['tests/**/*.test.js'],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      include: [
        'app.js',
        'controllers/**/*.js',
        'services/**/*.js',
        'middlewares/**/*.js',
        'models/**/*.js',
        'routes/**/*.js',
        'utils/**/*.js'
      ],
      exclude: [
        'node_modules/**',
        'tests/**',
        'scripts/**',
        'views/**',
        'config/**',
        'migrations/**',
        'seeders/**'
      ]
    }
  }
};
