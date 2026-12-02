// Jest 29 cannot require sanitize-html's ESM parser. Use the real package via Node.
jest.mock('sanitize-html', () =>
    process.getBuiltinModule('node:module').createRequire(__filename)('sanitize-html')
);
