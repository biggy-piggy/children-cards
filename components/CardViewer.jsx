'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

function shuffle(items) {
  const cards = [...items];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

export default function CardViewer({ deck }) {
  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [audioError, setAudioError] = useState(false);
  const touchStart = useRef(null);
  const audio = useRef(null);
  const card = cards?.[index];

  useEffect(() => {
    setCards(shuffle(deck.cards));
    setIndex(0);
  }, [deck.cards]);

  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, [card?.url]);

  const go = useCallback((delta) => {
    audio.current?.pause();
    setAudioError(false);
    setDirection(delta);
    setIndex((current) => (current + delta + deck.cards.length) % deck.cards.length);
  }, [deck.cards.length]);

  const playSound = useCallback(() => {
    const player = audio.current;
    if (!player) return;
    setAudioError(false);
    player.currentTime = 0;
    player.play().catch((error) => {
      if (error.name !== 'AbortError' && audio.current === player) setAudioError(true);
    });
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
          event.target.closest?.('input, textarea, select, [contenteditable]')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        go(event.key === 'ArrowRight' ? 1 : -1);
      }
      if (event.code === 'Space' && audio.current) {
        event.preventDefault();
        if (!event.repeat) playSound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, playSound]);
  const caption = card?.caption;
  const hasAudio = Boolean(card?.audioUrls.length);

  return (
    <main
      className="viewer page-shell"
      onTouchStart={(event) => {
        touchStart.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const distance = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(distance) > 50) go(distance < 0 ? 1 : -1);
        touchStart.current = null;
      }}
    >
      <header className="site-header">
        <Link href="/" className="brand"><span className="brand-mark">✳</span> карточки чудес</Link>
        <Link className="header-link" href="/change-cards">← Все наборы</Link>
      </header>
      <div className="viewer-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> НАБОР КАРТОЧЕК</span>
          <h1>{deck.name}</h1>
        </div>
        <div className="counter">
          <strong>{String(index + 1).padStart(2, '0')}</strong>
          <span>/ {String(deck.cards.length).padStart(2, '0')}</span>
        </div>
      </div>
      <div className="viewer-stage">
        <button className="nav-button" disabled={!card} onClick={() => go(-1)} aria-label="Предыдущая карточка">←</button>
        <figure className="viewer-card" key={card?.url} style={{ '--slide-direction': direction }}>
          {card && <img src={card.url} alt={card.name} draggable="false" />}
          {caption && (
            <figcaption className="viewer-caption">
              <strong>{caption.primary}</strong>
              {caption.secondary && <span>{caption.secondary}</span>}
            </figcaption>
          )}
        </figure>
        <button className="nav-button" disabled={!card} onClick={() => go(1)} aria-label="Следующая карточка">→</button>
      </div>
      {hasAudio && (
        <div className="sound-controls">
          <button type="button" onClick={playSound} aria-keyshortcuts="Space">
            <span aria-hidden="true">🔊</span> Послушать
          </button>
          <audio key={card.url} ref={audio} preload="auto" onError={() => setAudioError(true)}>
            {card.audioUrls.map((url, position) => (
              <source key={url} src={url} onError={() => {
                if (position === card.audioUrls.length - 1) setAudioError(true);
              }} />
            ))}
          </audio>
          {audioError && <p role="status">Не удалось воспроизвести звук</p>}
        </div>
      )}
      <div className="viewer-bottom">
        <span>← → Используйте стрелки или проведите пальцем</span>
        <div className="progress-track">
          <span style={{ width: `${((index + 1) / deck.cards.length) * 100}%` }} />
        </div>
      </div>
    </main>
  );
}
