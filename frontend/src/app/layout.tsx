import type { Metadata } from 'next';
import './globals.css';
import { branding } from '@/config/branding';
import { AuthProvider } from '@/lib/auth-context';
import { LanguageProvider } from '@/i18n/LanguageContext';

export const metadata: Metadata = {
  title: {
    template: `%s | ${branding.name}`,
    default: `${branding.name} - ${branding.tagline}`,
  },
  description: branding.description,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#F7F5EF] text-[#19251F] antialiased">
        <AuthProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
