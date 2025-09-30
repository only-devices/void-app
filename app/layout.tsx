import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import ToastProvider from '../components/ToastProvider'
import LayoutWrapper from '../components/LayoutWrapper'
import { Analytics } from '@vercel/analytics/react'
import '../instrumentation-client'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Void',
  description: 'Your finances don\'t have to be a black hole',
  keywords: 'finance, banking, plaid, money, budgeting, financial planning, void app',
  authors: [{ name: 'Void' }],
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
        <LayoutWrapper>
          {children}
        </LayoutWrapper>
        <ToastProvider />
        <Analytics />
      </body>
    </html>
  )
}