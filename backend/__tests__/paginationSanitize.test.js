const { parsePagination } = require('../utils/pagination');
const { sanitizeDescription } = require('../utils/sanitizeDescription');
const jobRouter = require('../routes/jobPosting.routes');
const internshipRouter = require('../routes/internshipPosting.routes');

describe('parsePagination', () => {
    test('defaults to the first page with ten items', () => {
        expect(parsePagination({})).toEqual({ page: 1, limit: 10, skip: 0 });
    });

    test('caps the limit and calculates skip using the capped limit', () => {
        expect(parsePagination({ page: '3', limit: '1000' }))
            .toEqual({ page: 3, limit: 100, skip: 200 });
    });

    test.each(['0', '-5'])('clamps limit %s to one', (limit) => {
        expect(parsePagination({ page: '2', limit })).toEqual({ page: 2, limit: 1, skip: 1 });
    });

    test.each(['garbage', '12items', '2.5', ['2']])('defaults invalid input %p', (value) => {
        expect(parsePagination({ page: value, limit: value }))
            .toEqual({ page: 1, limit: 10, skip: 0 });
    });

    test('honors custom defaults and caps', () => {
        expect(parsePagination({ page: '-1' }, { defaultLimit: 5, maxLimit: 8 }))
            .toEqual({ page: 1, limit: 5, skip: 0 });
        expect(parsePagination({ limit: '20' }, { maxLimit: 8 }).limit).toBe(8);
    });
});

describe('sanitizeDescription', () => {
    test('drops unsafe content, attributes, and URL schemes', () => {
        const html = '<script>bad()</script><style>bad</style><iframe>bad</iframe>' +
            '<xmp><img src="x" onerror="bad()"></xmp>' +
            '<p class="bad" id="bad" style="color:red" onerror="bad()">' +
            '<img src="x" onerror="bad()"><a href="javascript:bad()">open</a>' +
            '<a href="data:text/html,bad">data</a></p>';

        expect(sanitizeDescription(html)).toBe('<p><a>open</a><a>data</a></p>');
    });

    test('keeps allowed markup and link attributes', () => {
        const html = '<p>Details</p><ul><li><strong>Role</strong> ' +
            '<a href="https://example.com" title="Details" target="_blank">more</a></li></ul>';

        expect(sanitizeDescription(html)).toBe(html);
    });

    test('preserves plain text with newlines and punctuation', () => {
        const plainText = 'First line & details\nSecond line with 1 < 2\n';
        expect(sanitizeDescription(plainText)).toBe(plainText);
    });

    test.each([undefined, null, 42, { text: 'details' }])('preserves non-string value %p', (value) => {
        expect(sanitizeDescription(value)).toBe(value);
    });
});

test.each([
    ['job postings', jobRouter, ['/my-postings']],
    ['internship postings', internshipRouter, ['/my-postings', '/my/postings']],
])('%s register literal GET routes before /:id', (_name, router, paths) => {
    const getRouteIndex = (path) => router.stack.findIndex(({ route }) =>
        route?.methods.get && [route.path].flat().includes(path)
    );
    const byIdIndex = getRouteIndex('/:id');

    expect(byIdIndex).toBeGreaterThanOrEqual(0);
    for (const path of paths) {
        const myPostingsIndex = getRouteIndex(path);
        expect(myPostingsIndex).toBeGreaterThanOrEqual(0);
        expect(myPostingsIndex).toBeLessThan(byIdIndex);
    }
});
