const parseInteger = (value) => {
    if (typeof value === 'string' && /^[+-]?\d+$/.test(value.trim())) {
        value = Number(value);
    }
    return Number.isSafeInteger(value) ? value : undefined;
};

const parsePagination = (query, { defaultLimit = 10, maxLimit = 100 } = {}) => {
    const page = Math.max(1, parseInteger(query.page) ?? 1);
    const limit = Math.min(maxLimit, Math.max(1, parseInteger(query.limit) ?? defaultLimit));

    return { page, limit, skip: (page - 1) * limit };
};

module.exports = { parsePagination };
