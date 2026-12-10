const origin = 'https://keduholdings.vercel.app';

export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${origin}/sitemap.xml`,
  };
}
