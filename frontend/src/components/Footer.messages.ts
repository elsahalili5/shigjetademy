import { defineMessages } from '#/lib/i18n'

export const footerMessages = defineMessages({
  en: {
    tagline: "Education management for schools, academies, training centres and educators.",
    talkToUs: "Talk to us",
    columns: [
      { title: 'Product', links: [{ href: '/platform', label: 'Platform' }, { href: '/solutions', label: 'Solutions' }, { href: '/features', label: 'Features' }, { href: '/pricing', label: 'Pricing' }, { href: '/resources', label: 'Resources' }, { href: '/guide', label: 'Guide' }] },
      { title: 'Company', links: [{ href: '/about', label: 'About' }, { href: '/contact', label: 'Contact' }, { href: '/contact', label: 'Book a demo' }, { href: '/login', label: 'Log in' }] },
      { title: 'Legal', links: [{ href: '/privacy', label: 'Privacy Policy' }, { href: '/terms', label: 'Terms of Service' }, { href: '/security', label: 'Security' }] },
    ],
    rights: (year: number) => `© ${year} Shigjetademy · Built in Kosovo by Shigjeta LLC`,
  },
  sq: {
    tagline: "Menaxhim i arsimit për shkolla, akademi, qendra trajnimi dhe edukatorë.",
    talkToUs: "Na kontaktoni",
    columns: [
      { title: 'Produkti', links: [{ href: '/platform', label: 'Platforma' }, { href: '/solutions', label: 'Zgjidhjet' }, { href: '/features', label: 'Veçoritë' }, { href: '/pricing', label: 'Çmimet' }, { href: '/resources', label: 'Burime' }, { href: '/guide', label: 'Udhëzuesi' }] },
      { title: 'Kompania', links: [{ href: '/about', label: 'Rreth nesh' }, { href: '/contact', label: 'Kontakti' }, { href: '/contact', label: 'Rezervoni një demo' }, { href: '/login', label: 'Hyr' }] },
      { title: 'Ligjore', links: [{ href: '/privacy', label: 'Politika e privatësisë' }, { href: '/terms', label: 'Kushtet e shërbimit' }, { href: '/security', label: 'Siguria' }] },
    ],
    rights: (year: number) => `© ${year} Shigjetademy · Ndërtuar në Kosovë nga Shigjeta LLC`,
  },
})
