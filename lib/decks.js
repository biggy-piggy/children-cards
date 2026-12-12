import fs from 'node:fs';
import path from 'node:path';

const assetRoot = path.join(process.cwd(), 'assets');
const imagePattern = /\.(avif|gif|jpe?g|png|webp)$/i;

export const audioTypes = {
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg',
  oga: 'audio/ogg', opus: 'audio/ogg', m4a: 'audio/mp4',
  aac: 'audio/aac', flac: 'audio/flac', webm: 'audio/webm',
};

function deckNames() {
  if (!fs.existsSync(assetRoot)) return [];
  return fs.readdirSync(assetRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function readCaption(filePath) {
  const [first, second] = fs.readFileSync(filePath, 'utf8')
    .split(/[.,;:]/)
    .map((part) => part.trim())
    .filter(Boolean);

  return first ? { primary: second ?? first, secondary: second ? first : null } : null;
}

function readDeck(name, includeCaptions) {
  const directory = path.join(assetRoot, name);
  const files = fs.readdirSync(directory, { withFileTypes: true })
    .filter((file) => file.isFile())
    .map((file) => file.name)
    .sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }));
  const slug = encodeURIComponent(name);
  const url = (file) => `/api/cards/${slug}/${encodeURIComponent(file)}`;
  const sounds = new Map();
  const captions = new Map();
  for (const file of files) {
    const { name: stem, ext } = path.parse(file);
    const extension = ext.slice(1).toLowerCase();
    const key = stem.normalize('NFC');
    if (Object.hasOwn(audioTypes, extension)) {
      if (!sounds.has(key)) sounds.set(key, []);
      sounds.get(key).push(url(file));
    }
    if (includeCaptions && extension === 'txt' && !captions.has(key)) {
      captions.set(key, file);
    }
  }

  return {
    name,
    slug,
    cards: files.filter((file) => imagePattern.test(file)).map((file) => {
      const stem = path.parse(file).name;
      const key = stem.normalize('NFC');
      const captionFile = captions.get(key);
      const caption = captionFile ? readCaption(path.join(directory, captionFile)) : null;
      const imageUrl = url(file);
      // Replaced images need a fresh URL when the old artwork is still cached.
      const version = caption ? fs.statSync(path.join(directory, file)).mtimeMs : null;
      return {
        name: caption?.secondary ?? caption?.primary ?? stem.replace(/[-_]/g, ' '),
        caption,
        url: version === null ? imageUrl : `${imageUrl}?v=${version}`,
        audioUrls: sounds.get(key) ?? [],
      };
    }),
  };
}

export function getDecks() {
  return deckNames()
    .map((name) => readDeck(name, true))
    .filter((deck) => deck.cards.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

export function getDeck(name, { includeCaptions = true } = {}) {
  const names = deckNames();
  const directory = names.find((entry) => entry === name) ??
    names.find((entry) => encodeURIComponent(entry) === name);
  if (!directory) return undefined;
  const deck = readDeck(directory, includeCaptions);
  return deck.cards.length ? deck : undefined;
}
