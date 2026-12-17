'use client';
import Link from 'next/link';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

function shuffle(items) {
  const cards = [...items];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function wrap(index, count) {
  return ((index % count) + count) % count;
}

function useDeckImages(cards, index, direction) {
  const [images, setImages] = useState(() => new Map());

  // Finish the in-flight download even during key repeat, then follow the latest swipe.
  const nextUrl = useEffectEvent((seen) => {
    for (let offset = 0; offset < cards.length; offset++) {
      const { url } = cards[wrap(index + offset * direction, cards.length)];
      if (!seen.has(url)) return url;
    }
  });

  useEffect(() => {
    if (!cards) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function preload() {
      const files = new Map();
      while (!signal.aborted) {
        const url = nextUrl(files);
        if (!url) break;
        let blob = null;
        try {
          const response = await fetch(url, { signal });
          if (response.ok) blob = await response.blob();
        } catch {
          // A failed download leaves the embedded preview available.
        }
        if (signal.aborted) return;
        files.set(url, blob);
        setImages(new Map(files));
      }
    }

    preload();
    return () => controller.abort();
  }, [cards]);

  return images;
}

function CardFace({ card, blob, active, direction, repeating }) {
  const [src, setSrc] = useState(card.preview);
  const retry = active && blob === null;

  useEffect(() => {
    if (!blob && !retry) return;
    let cancelled = false;
    const full = new Image();
    full.src = blob ? URL.createObjectURL(blob) : card.url;
    full.decode().then(() => {
      if (!cancelled) setSrc(full.src);
    }, () => {
      // A broken original should never replace a usable preview.
    });
    return () => {
      cancelled = true;
      if (blob) URL.revokeObjectURL(full.src);
    };
  }, [blob, card.url, retry]);

  const caption = card.caption;
  return (
    <figure
      className={active ? 'viewer-card' : undefined}
      hidden={!active}
      style={{ '--slide-direction': direction, animation: repeating ? 'none' : undefined }}
    >
      <img src={src} alt={card.name} decoding="sync" draggable="false" />
      {active && caption && (
        <figcaption className="viewer-caption">
          <strong>{caption.primary}</strong>
          {caption.secondary && <span>{caption.secondary}</span>}
        </figcaption>
      )}
    </figure>
  );
}

function NavButton({ delta, go }) {
  const timer = useRef(null);
  const repeated = useRef(false);

  function stop() {
    clearTimeout(timer.current);
  }

  useEffect(() => {
    window.addEventListener('blur', stop);
    return () => {
      stop();
      window.removeEventListener('blur', stop);
    };
  }, []);

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    stop();
    repeated.current = false;
    timer.current = setTimeout(function repeat() {
      repeated.current = true;
      go(delta, true);
      timer.current = setTimeout(repeat, 140);
    }, 400);
  }

  return (
    <button
      className="nav-button"
      aria-label={delta > 0 ? 'Следующая карточка' : 'Предыдущая карточка'}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onClick={(event) => {
        if (!repeated.current || event.detail === 0) go(delta);
      }}
    >
      {delta > 0 ? '→' : '←'}
    </button>
  );
}

export default function CardViewer({ deck }) {
  const [cards, setCards] = useState(null);
  const [index, setIndex] = useState(0);
  const [repeating, setRepeating] = useState(false);
  const [direction, setDirection] = useState(1);
  const [audioError, setAudioError] = useState(false);
  const touchStart = useRef(null);
  const audio = useRef(null);
  const card = cards?.[index];
  const count = deck.cards.length;
  const images = useDeckImages(cards, index, direction);
  // Decode two ahead and keep the previous card ready for a quick reversal.
  const buffered = new Set([0, 1, 2, -1].map((step) => wrap(index + step * direction, count)));

  useEffect(() => {
    setCards(shuffle(deck.cards));
    setIndex(0);
    setRepeating(false);
    setDirection(1);
  }, [deck.cards]);

  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, [card?.url]);

  const go = useCallback((delta, repeat = false) => {
    audio.current?.pause();
    setAudioError(false);
    setDirection(delta);
    setRepeating(repeat);
    setIndex((current) => wrap(current + delta, count));
  }, [count]);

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
        go(event.key === 'ArrowRight' ? 1 : -1, event.repeat);
      }
      if (event.code === 'Space' && audio.current) {
        event.preventDefault();
        if (!event.repeat) playSound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, playSound]);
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
        <Link href="/" prefetch={false} className="brand"><span className="brand-mark">✳</span> карточки чудес</Link>
        <Link className="header-link" href="/change-cards" prefetch={false}>← Все наборы</Link>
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
        <NavButton delta={-1} go={go} />
        {cards ? [...buffered].map((position) => (
          <CardFace
            key={cards[position].url}
            card={cards[position]}
            blob={images.get(cards[position].url)}
            active={position === index}
            direction={direction}
            repeating={repeating}
          />
        )) : <figure className="viewer-card" />}
        <NavButton delta={1} go={go} />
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
