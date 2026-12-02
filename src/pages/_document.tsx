import { Html, Head, Main, NextScript } from 'next/document'
import { urlConstants } from '@/src/text/urlConstants'

// Structured data so search engines and AI assistants can read the
// organization's basic facts without parsing the page.
const organization = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'NGO'],
  '@id': 'https://sequoiafabrica.org/#organization',
  name: 'Sequoia Fabrica',
  alternateName: 'Sequoia Fabrica Community Makerspace',
  description:
    "Volunteer-run, 501(c)(3) non-profit community makerspace in San Francisco's Potrero Hill. Public classes and member access to tools for sewing and fiber arts, woodworking, electronics, digital fabrication, printmaking, crafts and fine arts.",
  url: 'https://sequoiafabrica.org',
  logo: 'https://sequoiafabrica.org/sf_logo_stacked.svg',
  image: 'https://sequoiafabrica.org/sequoia-banner.png',
  email: urlConstants.email,
  telephone: '+1-415-935-0478',
  taxID: '93-4496044',
  nonprofitStatus: 'Nonprofit501c3',
  foundingDate: '2023-11',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '1736 18th Street',
    addressLocality: 'San Francisco',
    addressRegion: 'CA',
    postalCode: '94107',
    addressCountry: 'US',
  },
  hasMap: urlConstants.googleMaps,
  sameAs: [
    urlConstants.instagram,
    urlConstants.mastodon,
    urlConstants.tiktok,
    urlConstants.meetup,
    urlConstants.bookWhen,
    urlConstants.donateOC,
    urlConstants.wiki,
  ],
}

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="alternate" type="text/plain" title="LLM-readable site guide" href="/llms.txt" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
        />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
