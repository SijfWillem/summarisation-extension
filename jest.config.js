module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'scripts/**/*.js',
    'popup/**/*.js',
    '!**/lib/**'
  ],
  moduleFileExtensions: ['js'],
  verbose: true
};
