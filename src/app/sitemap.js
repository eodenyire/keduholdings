const origin = 'https://keduholdings.vercel.app';
const staticRoutes = ['', '/about', '/businesses', '/locations', '/careers', '/contact', '/connect'];
const businessSlugs = [
  'kedu-apartments', 'kedu-general-shop', 'kedu-hardware', 'kedu-agrovet',
  'swahili-threads', 'kedu-cyber', 'kedu-farms', 'kedu-fashions',
  'kedu-brands', 'kedu-adverts', 'kedu-communication', 'kedu-millers',
];

export default function sitemap() {
  const paths = [
    ...staticRoutes,
    ...businessSlugs.map((slug) => `/businesses/${slug}`),
  ];
  return paths.map((path) => ({ url: `${origin}${path}` }));
}
