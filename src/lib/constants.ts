/**
 * Compatibility data for the original template components. The active public
 * website reads its portfolio from src/components/KeduSite.jsx. Keep this file
 * factual; do not add unverified services, testimonials, prices or contact data.
 */
export const siteConfig = {
  name: "Kedu Holdings Limited",
  description:
    "A growing Kenyan business group headquartered in Chala Town, Taveta, Taita Taveta County.",
  tagline: "Rooted in Taita. Growing beyond boundaries.",
  cta: {
    primary: "Explore our businesses",
    secondary: "Contact Kedu",
  },
};

export const trustIndicators = [
  "Headquartered in Taveta",
  "Growing business portfolio",
  "Businesses across multiple sectors",
];

export const navigation = [
  { name: "About", href: "/about" },
  { name: "Businesses", href: "/businesses" },
  { name: "Locations", href: "/locations" },
  { name: "Contact", href: "/contact" },
];

export const features = [
  {
    title: "Property & hospitality",
    description: "Kedu Apartments is part of the portfolio; two apartment properties are noted.",
    icon: "Building",
  },
  {
    title: "Retail & trade",
    description: "The portfolio includes Kedu General Shop, Kedu Hardware and Kedu Agrovet.",
    icon: "Store",
  },
  {
    title: "Agriculture",
    description: "Kedu Farms is part of the group; three farms are noted.",
    icon: "Sprout",
  },
  {
    title: "Fashion",
    description: "The fashion portfolio includes Swahili Threads and Kedu Fashions.",
    icon: "ShoppingBag",
  },
  {
    title: "Media & communications",
    description: "Kedu Brands, Kedu Adverts and Kedu Communication are named portfolio businesses.",
    icon: "Megaphone",
  },
  {
    title: "Industry & services",
    description: "The wider portfolio includes Kedu Millers and Kedu Cyber.",
    icon: "Factory",
  },
];

export const howItWorks: Array<{ step: number; title: string; description: string }> = [];
export const testimonials: Array<{
  quote: string;
  author: string;
  title: string;
  company: string;
  avatar: string;
}> = [];
export const pricing: Array<{
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: string;
  highlighted: boolean;
}> = [];

export const faqs = [
  {
    question: "Where is Kedu Holdings headquartered?",
    answer: "Kedu Holdings is headquartered in Chala Town, Taveta, Taita Taveta County, Kenya.",
  },
  {
    question: "Which businesses are part of the Kedu portfolio?",
    answer:
      "The listed businesses are Kedu Apartments, Kedu General Shop, Kedu Hardware, Kedu Agrovet, Swahili Threads, Kedu Cyber, Kedu Farms, Kedu Fashions, Kedu Brands, Kedu Adverts, Kedu Communication and Kedu Millers.",
  },
  {
    question: "How can I contact Kedu?",
    answer: "Call or WhatsApp Kedu on 0115036535.",
  },
];

export const logoCloud = [
  "Kedu Apartments",
  "Kedu General Shop",
  "Kedu Hardware",
  "Kedu Agrovet",
  "Swahili Threads",
  "Kedu Cyber",
  "Kedu Farms",
  "Kedu Fashions",
  "Kedu Brands",
  "Kedu Adverts",
  "Kedu Communication",
  "Kedu Millers",
];

export const footerLinks = {
  product: [
    { name: "Businesses", href: "/businesses" },
    { name: "Locations", href: "/locations" },
  ],
  company: [
    { name: "About Kedu", href: "/about" },
    { name: "Careers", href: "/careers" },
    { name: "Contact", href: "/contact" },
  ],
  resources: [],
  legal: [],
};

export const socialLinks: Array<{ name: string; href: string; icon: string }> = [];

export const contactInfo = {
  address: "Chala Town, Taveta, Taita Taveta County, Kenya",
  phone: "+254 115 036 535",
  email: "",
  whatsapp: "+254115036535",
};

export const companyInfo = {
  founded: "",
  registration: "Kedu Holdings Limited",
  location: "Chala Town, Taveta, Taita Taveta County, Kenya",
};
