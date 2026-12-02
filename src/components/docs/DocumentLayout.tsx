import Head from "next/head"
import { useRouter } from "next/router"
import SocialMeta from "@/src/components/SocialMeta/SocialMeta"

const SITE_DESCRIPTION = "Volunteer-run, non-profit community makerspace in San Francisco with classes and tools for sewing, woodworking, electronics, fabrication, crafts and fine arts.";


interface LayoutProps {
  children: React.ReactNode;
  metadata: { title?: string ; description?: string; };
}



export default function MdxLayout({ children, ...props}: LayoutProps ) {
    // Create any shared layout or styles here

    const { title, description } = props.metadata;
    const { pathname } = useRouter();
    const defaultTitle = title ? `${title} | Sequoia Fabrica` : "Sequoia Fabrica";
    const defaultDescription = description || SITE_DESCRIPTION;

    // Create any shared layout or styles here
    return (    
    <div>
            <Head>
                    <title key="metatitle">{defaultTitle}</title>
                    <meta key="metadesc" name="description" content={defaultDescription} />
                    {/* Plain markdown copy of this page, written by scripts/generate-ai-files.mjs */}
                    <link key="markdown" rel="alternate" type="text/markdown" href={`${pathname}.md`} />
            </Head>
            <SocialMeta title={defaultTitle} description={defaultDescription} path={pathname} />
            <div>
                    <div className="m-auto max-w-2xl p-5 my-8">
                            <div className="my-8">{children}</div>
                    </div>
            </div>
    </div>)
}
