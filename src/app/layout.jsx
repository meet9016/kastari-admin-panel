import './globals.css'
import AppProviders from '../components/AppProviders'

export const metadata = {
  title: 'Shri Surat Kshatriya Samaj Trust',
  description: 'Shri Surat Kshatriya Samaj Trust - Community Portal & Admin Panel',
  icons: {
    icon: '/kshatriya/images/logo/favicon.png'
  }
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
