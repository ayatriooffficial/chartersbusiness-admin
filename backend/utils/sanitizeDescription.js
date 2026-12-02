let sanitizeHtml = null;
try {
    sanitizeHtml = require('sanitize-html');
} catch {
    // sanitize-html's parser is ESM-only; older Node cannot require it.
    // Fall back to the conservative stripper below instead of crashing boot
    // (same guard pattern as livekit-server-sdk in aiInterviewService).
    sanitizeHtml = null;
}

const ALLOWED_TAGS = [
    'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'u', 's',
    'blockquote', 'code', 'pre', 'a', 'span', 'div',
];

const options = {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: { a: ['href', 'title', 'target'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    nonTextTags: ['script', 'style', 'iframe', 'textarea', 'option', 'noscript', 'template', 'xmp'],
};

// Fallback used only when sanitize-html cannot be required. Strips
// script-like blocks, disallowed tags, and all attributes except a safe
// href/title/target on anchors.
const fallbackSanitize = (value) => value
    .replace(/<(script|style|iframe|textarea|noscript|template|xmp)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (match, tag, attrs) => {
        const name = tag.toLowerCase();
        if (!ALLOWED_TAGS.includes(name)) return '';
        if (match.startsWith('</')) return `</${name}>`;
        if (name !== 'a') return `<${name}>`;
        const kept = [];
        const href = attrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
        const url = href && (href[1] ?? href[2] ?? href[3] ?? '').trim();
        if (url && /^(https?:|mailto:|tel:|\/|#)/i.test(url) && !/^\/\//.test(url)) {
            kept.push(`href="${url.replace(/"/g, '&quot;')}"`);
        }
        const title = attrs.match(/\btitle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
        if (title) kept.push(`title="${(title[1] ?? title[2]).replace(/"/g, '&quot;')}"`);
        if (/\btarget\s*=\s*(?:"_blank"|'_blank'|_blank\b)/i.test(attrs)) kept.push('target="_blank"');
        return kept.length ? `<a ${kept.join(' ')}>` : '<a>';
    });

const sanitizeDescription = (value) => {
    // Preserve plain text without re-encoding ampersands or comparison signs.
    if (typeof value !== 'string' || !/<[a-z!/?]/i.test(value)) {
        return value;
    }

    return sanitizeHtml ? sanitizeHtml(value, options) : fallbackSanitize(value);
};

module.exports = { sanitizeDescription };
