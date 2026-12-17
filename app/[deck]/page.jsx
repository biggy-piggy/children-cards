import path from 'node:path';
import sharp from 'sharp';
import { notFound } from 'next/navigation';
import { getDeck, getDecks } from '../../lib/decks';
import CardViewer from '../../components/CardViewer';

export function generateStaticParams() { return getDecks().map((deck) => ({ deck: deck.name })); }
export async function generateMetadata({ params }) { const deck = getDeck((await params).deck); return { title: deck ? `${deck.name} — Карточки чудес` : 'Набор не найден' }; }

// Embed a small copy in the static page so paging never waits for the image API.
async function withPreview(deckName, { file, ...card }) {
  const image = await sharp(path.join(process.cwd(), 'assets', deckName, file))
    .autoOrient()
    .resize(128, 128, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 55, alphaQuality: 50 })
    .toBuffer();
  return { ...card, preview: `data:image/webp;base64,${image.toString('base64')}` };
}

export default async function DeckPage({ params }) {
  const deck = getDeck((await params).deck);
  if (!deck) notFound();
  const cards = await Promise.all(deck.cards.map((card) => withPreview(deck.name, card)));
  return <CardViewer key={deck.slug} deck={{ ...deck, cards }} />;
}
