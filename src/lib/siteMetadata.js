const socialImage = {
  url: '/images/hero-taveta.webp',
  width: 1920,
  height: 1080,
  alt: 'Illustrative landscape at sunrise',
};

export function createPageMetadata({ title, description, path }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${title} | Kedu Holdings`,
      description,
      type: 'website',
      siteName: 'Kedu Holdings',
      url: path,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Kedu Holdings`,
      description,
      images: [socialImage.url],
    },
  };
}
