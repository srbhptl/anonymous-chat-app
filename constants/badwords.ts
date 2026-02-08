// Content filter word list
// This list is used to filter inappropriate content in chat messages
// Words are stored in lowercase for case-insensitive matching

export const badWords: string[] = [
  // Profanity and vulgar language
  'fuck', 'fucking', 'fucker', 'fucked', 'fucks',
  'shit', 'shitty', 'bullshit', 'shitting',
  'ass', 'asshole', 'asses', 'dumbass',
  'bitch', 'bitches', 'bitchy',
  'damn', 'dammit', 'goddamn',
  'crap', 'crappy',
  'dick', 'dicks', 'dickhead',
  'cock', 'cocks',
  'pussy', 'pussies',
  'bastard', 'bastards',
  'whore', 'whores',
  'slut', 'sluts', 'slutty',
  'cunt', 'cunts',
  'piss', 'pissed', 'pissing',

  // Slurs and hate speech (abbreviated/partial)
  'nigger', 'nigga', 'nig',
  'fag', 'faggot', 'fags',
  'retard', 'retarded',
  'spic', 'spics',
  'chink', 'chinks',
  'kike', 'kikes',
  'wetback',
  'cracker',
  'honky',
  'gook',
  'jap',

  // Sexual content
  'sex', 'sexy', 'sexual',
  'porn', 'porno', 'pornography',
  'nude', 'nudes', 'naked',
  'horny',
  'boobs', 'boob', 'tits', 'titties',
  'penis', 'vagina',
  'erection', 'erect',
  'orgasm', 'cum', 'cumming',
  'masturbate', 'masturbation',
  'blowjob', 'handjob',
  'dildo', 'vibrator',

  // Violence and threats
  'kill', 'killing', 'killed',
  'murder', 'murdered',
  'suicide', 'suicidal',
  'rape', 'raped', 'rapist',
  'terrorist', 'terrorism',
  'bomb', 'bombing',

  // Personal info solicitation red flags
  'snapchat', 'instagram', 'whatsapp', 'telegram',
  'kik', 'discord',
  'phonenumber', 'phone number',
  'address', 'location',
  'meetup', 'meet up', 'meet me',

  // Additional inappropriate terms
  'hentai', 'xxx',
  'hooker', 'escort',
  'weed', 'cocaine', 'heroin', 'meth',
  'drug dealer',
];

// Create a Set for faster lookups
export const badWordsSet = new Set(badWords.map(word => word.toLowerCase()));

// Regex pattern for matching bad words (word boundaries)
export const badWordPattern = new RegExp(
  `\\b(${badWords.join('|')})\\b`,
  'gi'
);

/**
 * Check if text contains bad words
 */
export function containsBadWords(text: string): boolean {
  const normalizedText = text.toLowerCase();
  return badWords.some(word => normalizedText.includes(word));
}

/**
 * Filter bad words by replacing with asterisks
 */
export function filterBadWords(text: string): string {
  return text.replace(badWordPattern, (match) => '*'.repeat(match.length));
}

/**
 * Get list of bad words found in text
 */
export function findBadWords(text: string): string[] {
  const normalizedText = text.toLowerCase();
  return badWords.filter(word => normalizedText.includes(word));
}

export default badWords;
