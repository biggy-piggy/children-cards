'use client';

import { useLinkStatus } from 'next/link';

export default function DeckLoading() {
  const { pending } = useLinkStatus();

  return (
    <span role="status" className="deck-loading">
      {pending && <span>Открываем…</span>}
    </span>
  );
}
