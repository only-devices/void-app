import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { GlobalPlaidLinkProvider } from '../components/GlobalPlaidLink'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Deficit - Personal Finance Dashboard',
  description: 'Beautiful personal finance management powered by Plaid',
  keywords: 'finance, banking, plaid, money, budgeting, financial planning, deficit',
  authors: [{ name: 'Deficit' }],
}

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        {/* Preload Google Fonts for better performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className={`${inter.className} antialiased`} suppressHydrationWarning>
        <GlobalPlaidLinkProvider>
          {children}
        </GlobalPlaidLinkProvider>
      </body>
    </html>
  )
}