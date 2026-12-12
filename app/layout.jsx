import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

const appName = 'Карточки чудес';

export const metadata = {
  title: appName,
  appleWebApp: { title: appName },
  description: 'Яркие карточки для маленьких открытий',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
