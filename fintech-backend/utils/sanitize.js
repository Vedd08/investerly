const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// Makes user input safe to interpolate into HTML text and quoted attributes.
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

// For single-line fields: control characters (including newlines) become spaces.
const toSingleLine = (value) =>
  typeof value === 'string' ? value.replace(/\p{Cc}+/gu, ' ').trim() : value;

module.exports = { escapeHtml, toSingleLine };
