import Link from 'next/link';
import { getDecks } from '../lib/decks';

export default function Home() {
  const decks = getDecks();
  const sample = decks[0]?.cards.slice(0, 3) ?? [];
  return <main className="home page-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="site-header"><Link href="/" className="brand"><span className="brand-mark">✳</span> карточки чудес</Link><span className="header-note">Играем · Узнаём · Запоминаем</span></header>
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot" /> МАЛЕНЬКИЕ ОТКРЫТИЯ КАЖДЫЙ ДЕНЬ</span><h1>Мир полон<br /><em>чудес.</em><span className="star">✦</span></h1><p>Листайте яркие карточки, знакомьтесь с героями и превращайте каждый день в маленькое приключение.</p><Link className="primary-button" href="/change-cards">Начать игру <span>↗</span></Link><div className="hero-foot"><span className="tiny-spark">✧</span> Выберите набор и листайте в своём темпе</div></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="float-star star-one">✦</div><div className="float-star star-two">✳</div>{sample.map((card, index) => <div className={`stack-card stack-${index}`} key={card.url}><img src={card.url} alt="" /></div>)}<div className="hero-sticker">50<br/><small>карточек</small></div></div>
    </section>
    <footer className="home-footer"><span>С любовью к любопытству</span><span>Листайте, удивляйтесь, повторяйте ✳</span></footer>
  </main>;
}
