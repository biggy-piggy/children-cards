import { notFound } from 'next/navigation';
import { getDeck, getDecks } from '../../lib/decks';
import CardViewer from '../../components/CardViewer';

export function generateStaticParams() { return getDecks().map((deck) => ({ deck: deck.name })); }
export async function generateMetadata({ params }) { const deck = getDeck((await params).deck); return { title: deck ? `${deck.name} — Карточки чудес` : 'Набор не найден' }; }
export default async function DeckPage({ params }) {
  const deck = getDeck((await params).deck);
  if (!deck) notFound();
  return <CardViewer key={deck.slug} deck={deck} />;
}
