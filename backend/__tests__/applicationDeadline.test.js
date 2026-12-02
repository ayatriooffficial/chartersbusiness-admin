const JobPosting = require('../models/JobPosting.model');
const InternshipPosting = require('../models/InternshipPosting.model');
const jobs = require('../controllers/jobPosting.controller');
const internships = require('../controllers/internshipPosting.controller');

function invoke(handler, body) {
    const req = { body, params: { id: 'posting-id' }, user: { id: 'owner-id' } };
    return new Promise((resolve, reject) => {
        handler(req, { status: () => ({ json: resolve }) }, reject);
    });
}

describe.each([
    ['job', JobPosting, jobs.createJobPosting, jobs.updateJobPosting, {
        jobType: 'Full-time', salary: '1000', experience: '1 year',
    }],
    ['internship', InternshipPosting, internships.createInternshipPosting,
        internships.updateInternshipPosting, {
            internshipType: 'Full-time', stipend: '1000', duration: '3 months',
        }],
])('%s application deadline', (_type, Model, create, update, roleFields) => {
    const body = { title: 'Role', location: 'Remote', category: 'Engineering',
        description: 'Role details', ...roleFields };
    const date = new Date('2026-08-31T00:00:00.000Z');

    beforeEach(() => {
        jest.spyOn(Model, 'create').mockImplementation(async (data) => data);
        jest.spyOn(Model, 'findById').mockResolvedValue({ createdBy: 'owner-id' });
        jest.spyOn(Model, 'findByIdAndUpdate').mockImplementation((_id, updates) => ({
            populate: async () => updates,
        }));
    });

    afterEach(() => jest.restoreAllMocks());

    test('model defaults to null and stores dates as Date values', () => {
        expect(new Model().applicationDeadline).toBeNull();
        expect(new Model({ applicationDeadline: '2026-08-31' }).applicationDeadline).toEqual(date);
    });

    test('sets the deadline on create and update', async () => {
        const applicationDeadline = '2026-08-31';
        await invoke(create, { ...body, applicationDeadline });
        expect(Model.create).toHaveBeenCalledWith(expect.objectContaining({ applicationDeadline: date }));
        await invoke(update, { applicationDeadline });
        expect(Model.findByIdAndUpdate.mock.calls[0][1]).toEqual({ applicationDeadline: date });
    });

    test('leaves the deadline unchanged on update when omitted', async () => {
        await invoke(update, { title: 'New title' });
        expect(Model.findByIdAndUpdate.mock.calls[0][1]).toEqual({ title: 'New title' });
        await invoke(create, body);
        expect(Model.create).toHaveBeenCalledWith(expect.objectContaining({ applicationDeadline: null }));
    });

    test.each([null, ''])('normalizes %p to null on create and update', async (applicationDeadline) => {
        await invoke(create, { ...body, applicationDeadline });
        expect(Model.create).toHaveBeenCalledWith(expect.objectContaining({ applicationDeadline: null }));
        await invoke(update, { applicationDeadline });
        expect(Model.findByIdAndUpdate.mock.calls[0][1]).toEqual({ applicationDeadline: null });
    });

    test.each(['invalid', '2026-02-30', '2026-02-30T00:00:00Z', false])('rejects invalid deadline %p', async (applicationDeadline) => {
        const error = { statusCode: 400, message: 'Application deadline must be a valid date' };
        await expect(invoke(create, { ...body, applicationDeadline })).rejects.toMatchObject(error);
        await expect(invoke(update, { applicationDeadline })).rejects.toMatchObject(error);
        expect(Model.create).not.toHaveBeenCalled();
        expect(Model.findByIdAndUpdate).not.toHaveBeenCalled();
    });
});
