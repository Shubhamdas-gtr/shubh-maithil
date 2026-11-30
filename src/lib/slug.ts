/**
 * URL slugs, including Devanagari names.
 *
 * `/[^a-z0-9]+/` alone turns "मखाना" into an empty string, which produced
 * `/products/` and a broken link. Transliterate Devanagari first, then apply
 * the usual ASCII slug rules.
 *
 * The transliteration is lossy but predictable. It is not a replacement for a
 * proper ISO 15919 converter; it exists so a Hindi product name yields a
 * readable, stable URL instead of nothing.
 */

const INDEPENDENT_VOWELS: Record<string, string> = {
  अ: "a",
  आ: "aa",
  इ: "i",
  ई: "ee",
  उ: "u",
  ऊ: "oo",
  ऋ: "ri",
  ए: "e",
  ऐ: "ai",
  ओ: "o",
  औ: "au",
};

const MATRAS: Record<string, string> = {
  "ा": "aa",
  "ि": "i",
  "ी": "ee",
  "ु": "u",
  "ू": "oo",
  "ृ": "ri",
  "े": "e",
  "ै": "ai",
  "ो": "o",
  "ौ": "au",
  "ॅ": "e",
  "ॉ": "o",
  "ॢ": "li",
};

const CONSONANTS: Record<string, string> = {
  क: "k",
  ख: "kh",
  ग: "g",
  घ: "gh",
  ङ: "ng",
  च: "ch",
  छ: "chh",
  ज: "j",
  झ: "jh",
  ञ: "ny",
  ट: "t",
  ठ: "th",
  ड: "d",
  ढ: "dh",
  ण: "n",
  त: "t",
  थ: "th",
  द: "d",
  ध: "dh",
  न: "n",
  प: "p",
  फ: "ph",
  ब: "b",
  भ: "bh",
  म: "m",
  य: "y",
  र: "r",
  ल: "l",
  व: "v",
  श: "sh",
  ष: "sh",
  स: "s",
  ह: "h",
  ळ: "l",
};

const SIGNS: Record<string, string> = {
  "ं": "n",
  "ँ": "n",
  "ः": "h",
  "्": "",
  "ऽ": "",
  "।": "",
  "॥": "",
  "॰": "",
};

const DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function transliterate(input: string): string {
  const chars = Array.from(input);
  let output = "";

  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    const next = chars[index + 1];

    if (char in CONSONANTS) {
      output += CONSONANTS[char];

      // Hindi drops the inherent "a" at the end of a word and before a
      // matra or virama. Keep it before another consonant and before the
      // anusvara/visarga, where it is actually pronounced (भंडार -> bhandaar).
      const nextIsConsonant = next !== undefined && next in CONSONANTS;
      const nextIsNasal = next === "ं" || next === "ँ" || next === "ः";
      output += nextIsConsonant || nextIsNasal ? "a" : "";
      continue;
    }

    if (char in INDEPENDENT_VOWELS) {
      output += INDEPENDENT_VOWELS[char];
      continue;
    }

    if (char in MATRAS) {
      output += MATRAS[char];
      continue;
    }

    if (char in SIGNS) {
      output += SIGNS[char];
      continue;
    }

    if (char in DIGITS) {
      output += DIGITS[char];
      continue;
    }

    output += char;
  }

  return output;
}

export function slugify(value: string): string {
  const ascii = transliterate(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  return ascii
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
