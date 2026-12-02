const ContactEnquiry = require('../models/ContactEnquiry.model.js');
const { submitContactEnquiry } = require('../controllers/contactEnquiry.controller.js');
const { sendContactEnquiryNotification } = require('../services/email.service.js');

jest.mock('../services/email.service.js', () => ({
  sendContactEnquiryNotification: jest.fn(),
}));

test('a filled honeypot returns success without saving or sending email', async () => {
  const save = jest.spyOn(ContactEnquiry.prototype, 'save').mockRejectedValue(new Error('Unexpected save'));
  const req = {
    body: { website: 'http://spam.example', fullName: 'Bot', email: 'bot@example.com', enquiryType: 'Admission' },
  };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();

  try {
    await submitContactEnquiry(req, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      statusCode: 201,
      data: { id: null, status: 'new' },
      message: 'Contact enquiry submitted successfully',
      success: true,
    });
    expect(save).not.toHaveBeenCalled();
    expect(sendContactEnquiryNotification).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  } finally {
    save.mockRestore();
  }
});

test('an empty body still passes a 400 validation error to next', async () => {
  const res = { status: jest.fn(), json: jest.fn() };
  const error = await new Promise((resolve) => submitContactEnquiry({ body: {} }, res, resolve));

  expect(error).toMatchObject({
    statusCode: 400,
    message: 'Please provide your full name and email',
  });
});
