const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  testEnvironment: "jsdom",
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/'],
  setupFilesAfterEnv: ['<rootDir>/jest/setupFilesAfterEnv.ts'],
  collectCoverageFrom: ['src/**/*.{ts,tsx,js}', '!src/**/__tests__/**'],
  coverageReporters: ['text', 'text-summary'],
  coverageThreshold: { global: { statements: 95, branches: 90, functions: 95, lines: 95 } },
  moduleNameMapper: {
    '\\.(s?css)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga|pdf|svg|avif)$': '<rootDir>/jest/moduleMapper/fileMock.js',
  }
}

module.exports = createJestConfig(customJestConfig)