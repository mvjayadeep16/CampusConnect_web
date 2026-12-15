export const PROFANITY_LIST = [
  "badword",
  "abuse",
  "fake",
  "scam",
  "hate",
  "trash",
  "idiot",
  "stupid",
  "crap",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dumb",
  "spam",
] as const;

export interface ProfanityCheckResult {
  contains: boolean;
  word?: string;
}

export function checkProfanity(text: string): ProfanityCheckResult {
  if (!text) return { contains: false };
  const lower = text.toLowerCase();
  for (const word of PROFANITY_LIST) {
    const regex = new RegExp(`\\b${word}\\b`, "i");
    if (regex.test(lower)) {
      return { contains: true, word };
    }
  }
  return { contains: false };
}
