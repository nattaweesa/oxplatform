import type { Metadata } from "next"
import "./globals.css"

export const metadata: Metadata = {
  title: "OX Platform — Application Operation Excellence",
  description: "AI-powered Workforce Management platform using multi-agent orchestration",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
