import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'IPAI Music Generator',
  description: 'Generate AI music tracks from prompts or scripts',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="text-white">{children}</body>
    </html>
  )
}
