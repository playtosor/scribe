// Text normalization shared by the corpus builder and the citation verifier.
// Qwen chat output is watermarked with Latin look-alike letters (Cyrillic/Greek) and
// invisible characters (variation selectors, zero-width, bidi marks). Both must be
// neutralized, otherwise verbatim citation matching fails on visually identical text.
"use strict";

const HOMOGLYPHS = {
  "а": "a", "в": "b", "е": "e", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t",
  "у": "y", "х": "x", "і": "i", "ї": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "һ": "h", "ӏ": "l", "ԛ": "q",
  "ԝ": "w", "ɡ": "g", "ν": "v", "ο": "o", "ρ": "p", "ϲ": "c", "ϳ": "j", "ι": "i", "κ": "k", "α": "a",
  "А": "A", "В": "B", "Е": "E", "К": "K", "М": "M", "Н": "H", "О": "O", "Р": "P", "С": "C", "Т": "T",
  "У": "Y", "Х": "X", "І": "I", "Ј": "J", "Ѕ": "S", "Ԁ": "D", "Һ": "H", "Ӏ": "I", "Ԛ": "Q", "Ԝ": "W",
  "Α": "A", "Β": "B", "Ε": "E", "Ζ": "Z", "Η": "H", "Ι": "I", "Κ": "K", "Μ": "M", "Ν": "N", "Ο": "O",
  "Ρ": "P", "Τ": "T", "Υ": "Y", "Χ": "X", "Ϲ": "C",
};
const HOMOGLYPH_RE = new RegExp(`[${Object.keys(HOMOGLYPHS).join("")}]`, "g");
// Variation selectors, zero-width chars, bidi marks, word joiner/invisible operators, BOM, soft hyphen,
// supplementary variation selectors.
const INVISIBLE_RE = /[\uFE00-\uFE0F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]|[\u{E0100}-\u{E01EF}]/gu;

function normalize(text) {
  return String(text)
    .replace(INVISIBLE_RE, "")
    .replace(HOMOGLYPH_RE, (c) => HOMOGLYPHS[c])
    .normalize("NFC");
}

// Looser form used only for matching: also folds typographic quotes/dashes/spaces and collapses whitespace.
function matchKey(text) {
  return normalize(text)
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033\u00AB\u00BB]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u00A0\u202F\u2007\u2009]/g, " ")
    .replace(/\u2026/g, "...")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

module.exports = { normalize, matchKey };
