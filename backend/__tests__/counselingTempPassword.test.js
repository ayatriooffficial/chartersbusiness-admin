const bcrypt = require('bcryptjs');
const Counseling = require('../models/Counseling.model.js');
const User = require('../models/User.model.js');
const { submitCounseling } = require('../controllers/counseling.controller.js');

jest.mock('../models/Counseling.model.js', () => ({ create: jest.fn() }));
jest.mock('../models/User.model.js', () => ({
  findOne: jest.fn(),
  generateRandomPassword: jest.fn(),
  create: jest.fn(),
}));

test('new counseling users receive the generated password and store a temporary password hash', async () => {
  const generatedPassword = 'ABCD1234';
  User.findOne.mockResolvedValue(null);
  User.generateRandomPassword.mockReturnValue(generatedPassword);
  User.create.mockImplementation(async (args) => ({ _id: 'u1', ...args }));
  Counseling.create.mockImplementation(async ({ email, name, program }) => ({
    counselingNumber: 'C1', _id: 'c1', email, name, program,
  }));

  const req = {
    body: {
      name: 'Test User',
      email: 'test@example.com',
      program: 'CMP',
      counselingDate: '2026-12-10',
      counselingTime: '10:00',
      agreeToTerms: true,
    },
    user: null,
  };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  // asyncHandler does not return the controller promise, so wait for json or next.
  const response = await new Promise((resolve, reject) => {
    res.json.mockImplementation(resolve);
    submitCounseling(req, res, jest.fn(reject));
  });

  expect(User.create).toHaveBeenCalledTimes(1);
  const [{ password, tempPassword }] = User.create.mock.calls[0];
  expect(password).toBe(generatedPassword);
  expect(tempPassword).not.toBe(generatedPassword);
  expect(tempPassword).toMatch(/^\$2[aby]\$10\$/);
  expect(await bcrypt.compare(generatedPassword, tempPassword)).toBe(true);
  expect(await bcrypt.compare('wrong-password', tempPassword)).toBe(false);

  expect(res.status).toHaveBeenCalledWith(201);
  expect(response.data).toMatchObject({ generatedPassword, isNewUser: true });
});

test('the user pre-save hooks hash a loaded plaintext temporary password only once', async () => {
  const RealUser = jest.requireActual('../models/User.model.js');
  const originalPasswordHash = await bcrypt.hash('original-password', 4);
  const user = RealUser.hydrate({
    name: 'Test User',
    email: 'test@example.com',
    password: originalPasswordHash,
    tempPassword: 'ABCD1234',
  });
  const runPreSave = () => new Promise((resolve, reject) => {
    RealUser.schema.s.hooks.execPre('save', user, [], (err) => {
      if (err) return reject(err);
      resolve();
    });
  });

  await runPreSave();
  const tempPasswordHash = user.tempPassword;
  expect(tempPasswordHash).toMatch(/^\$2[aby]\$10\$/);
  expect(await bcrypt.compare('ABCD1234', tempPasswordHash)).toBe(true);
  expect(user.password).toBe(originalPasswordHash);

  await runPreSave();
  expect(user.tempPassword).toBe(tempPasswordHash);
});
