import Link from 'next/link';
import DeckLoading from '../../components/DeckLoading';
import { getDecks } from '../../lib/decks';

export default function ChangeCards() {
  const decks = getDecks();
  return (
    <main className="listing page-shell">
      <header className="site-header">
        <Link href="/" className="brand"><span className="brand-mark">✳</span> карточки чудес</Link>
        <Link className="header-link" href="/">← На главную</Link>
      </header>
      <div className="listing-intro">
        <span className="eyebrow"><span className="eyebrow-dot" /> ВЫБЕРИТЕ ПРИКЛЮЧЕНИЕ</span>
        <h1>Какие карточки<br/><em>смотрим сегодня?</em></h1>
        <p>Откройте набор и отправляйтесь навстречу новым героям.</p>
      </div>
      <div className="deck-grid">
        {decks.map((deck) => (
          <Link className="deck-tile" prefetch={false} href={`/${deck.slug}`} key={deck.name}>
            <div className="deck-preview">
              {deck.cards.slice(0, 3).map((card, index) => (
                <div className={`deck-preview-card deck-preview-${index}`} key={card.url}>
                  <img src={card.url} alt="" />
                </div>
              ))}
              <DeckLoading />
            </div>
            <div className="deck-info">
              <div>
                <span className="deck-label">НАБОР КАРТОЧЕК</span>
                <h2>{deck.name}</h2>
                <span className="deck-count">{deck.cards.length} карточек</span>
              </div>
              <span className="deck-arrow">↗</span>
            </div>
          </Link>
        ))}
      </div>
      {decks.length === 0 && (
        <div className="empty">Добавьте изображения в папку <code>assets/Название набора</code>, и набор появится здесь.</div>
      )}
    </main>
  );
}
