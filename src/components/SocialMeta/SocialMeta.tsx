import Head from "next/head"

export const SITE_URL = "https://sequoiafabrica.org"
const SITE_NAME = "Sequoia Fabrica"
const DEFAULT_IMAGE = {
  url: `${SITE_URL}/images/og-image.jpg`,
  width: 1200,
  height: 630,
  alt: "A wall of woodworking tools at the Sequoia Fabrica makerspace in San Francisco",
}

interface SocialMetaProps {
  title: string
  description: string
  // Path of the page, such as "/docs/faq" or "/".
  path: string
}

// Open Graph and Twitter card tags, so links to the site unfurl with a
// title, description and image on social media and in chat apps.
export default function SocialMeta({ title, description, path }: SocialMetaProps) {
  const url = `${SITE_URL}${path === "/" ? "/" : path}`
  return (
    <Head>
      <link key="canonical" rel="canonical" href={url} />
      <meta key="og:type" property="og:type" content="website" />
      <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
      <meta key="og:locale" property="og:locale" content="en_US" />
      <meta key="og:url" property="og:url" content={url} />
      <meta key="og:title" property="og:title" content={title} />
      <meta key="og:description" property="og:description" content={description} />
      <meta key="og:image" property="og:image" content={DEFAULT_IMAGE.url} />
      <meta key="og:image:type" property="og:image:type" content="image/jpeg" />
      <meta key="og:image:width" property="og:image:width" content={String(DEFAULT_IMAGE.width)} />
      <meta key="og:image:height" property="og:image:height" content={String(DEFAULT_IMAGE.height)} />
      <meta key="og:image:alt" property="og:image:alt" content={DEFAULT_IMAGE.alt} />
      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta key="twitter:title" name="twitter:title" content={title} />
      <meta key="twitter:description" name="twitter:description" content={description} />
      <meta key="twitter:image" name="twitter:image" content={DEFAULT_IMAGE.url} />
      <meta key="twitter:image:alt" name="twitter:image:alt" content={DEFAULT_IMAGE.alt} />
    </Head>
  )
}
