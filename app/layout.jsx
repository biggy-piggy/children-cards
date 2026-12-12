import './globals.css';

export const metadata = {
  title: 'Карточки чудес',
  description: 'Яркие карточки для маленьких открытий',
};

export default function RootLayout({ children }) {
  return <html lang="ru"><body>{children}</body></html>;
}
