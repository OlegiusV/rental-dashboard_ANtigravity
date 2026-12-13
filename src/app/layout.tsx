import type { Metadata, Viewport } from 'next';
import './globals.css';
import AutoRefresh from '@/components/AutoRefresh';
import NavLinks from '@/components/NavLinks';

export const metadata: Metadata = {
  title: 'Rental Dashboard',
  description: 'Premium dashboard for rental management',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'RentalDash',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0f172a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>
        <div className="layout-container">
          {/* Mobile Header */}
          <header className="mobile-header">
            <h1>Rental<span className="accent-text">Dash</span></h1>
            <div className="mobile-status-badge">
              <span className="status-dot pulse" />
              <span>Онлайн</span>
            </div>
          </header>

          {/* Sidebar */}
          <aside className="sidebar glass-panel">
            <div className="sidebar-header">
              <h1>Rental<span className="accent-text">Dash</span></h1>
              <p>Property Management</p>
            </div>

            <NavLinks />
            
            <div className="status-widget">
              <div className="status-indicator">
                <div className="status-dot pulse"></div>
                <span>Система онлайн</span>
              </div>
              <p>Auto-sync active</p>
            </div>
          </aside>

          {/* Main Content */}
          <main className="main-content">
            <div className="animate-fade-in">
              {children}
            </div>
          </main>
          
          <AutoRefresh intervalMs={180000} /> {/* Refresh every 3 minutes */}
        </div>
      </body>
    </html>
  );
}
