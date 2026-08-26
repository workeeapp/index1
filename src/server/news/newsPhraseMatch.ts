export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&rsquo;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

export function normalizeMatchText(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[“”„‟״]/g, '"')
    .replace(/[‘’‚׳']/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function foldHebrewKtiv(value: string): string {
  return value.replace(/(?<=\S)[וי]/g, "");
}

function hebrewInitialsVariant(phrase: string): string | null {
  const words = phrase.split(" ").filter(Boolean);
  if (words.length < 3 || !words.every((word) => /[\u0590-\u05FF]/.test(word))) {
    return null;
  }

  const initials = words.slice(1).map((word) => word[0]).join('"');
  if (initials.replace(/"/g, "").length < 2) {
    return null;
  }

  return `${words[0]} ${initials}`;
}

export function phraseUrlSlugs(phrase: string): string[] {
  const words = normalizeMatchText(phrase).split(" ").filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  const slugs = new Set<string>();
  const hyphen = words.join("-");
  slugs.add(hyphen);
  return [...slugs];
}

export function phraseSearchForms(phrase: string): string[] {
  const base = normalizeMatchText(phrase);
  if (!base) {
    return [];
  }

  const forms = new Set<string>([base]);
  const folded = foldHebrewKtiv(base);
  if (folded) {
    forms.add(folded);
  }

  const initials = hebrewInitialsVariant(base);
  if (initials) {
    forms.add(initials);
    const foldedInitials = foldHebrewKtiv(initials);
    if (foldedInitials) {
      forms.add(foldedInitials);
    }
  }

  return [...forms];
}

export function textContainsPhrase(haystackRaw: string, phrase: string): boolean {
  const haystack = normalizeMatchText(haystackRaw);
  const haystackFolded = foldHebrewKtiv(haystack);
  for (const form of phraseSearchForms(phrase)) {
    if (haystack.includes(form) || haystackFolded.includes(foldHebrewKtiv(form))) {
      return true;
    }
  }
  return false;
}
