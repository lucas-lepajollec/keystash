import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-mono-stack',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'KeyStash — Minimalist Secret Vault',
  description: 'Ultra-fast, self-hosted API token and secret manager for homelab and NAS.',
  manifest: '/manifest.json',
  applicationName: 'KeyStash',
  appleWebApp: {
    capable: true,
    title: 'KeyStash',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/**
 * Applies the stored theme before first paint so light-mode users never
 * get a dark flash. Kept inline and dependency-free on purpose.
 */
const THEME_BOOTSTRAP = `(function(){var t='dark';try{t=localStorage.getItem('keystash_theme')||t}catch(e){}var d=t==='light'?false:t==='system'?matchMedia('(prefers-color-scheme: dark)').matches:true;document.documentElement.classList.toggle('dark',d)})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Set by `src/proxy.ts`; the policy refuses inline scripts without it.
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <html
      lang="en"
      className={`dark ${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
