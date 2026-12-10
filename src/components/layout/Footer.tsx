import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { FooterLinkColumn } from "@/components/ui/FooterLinkColumn";
import { getIcon } from "@/lib/icons";
import { siteConfig, footerLinks, socialLinks, contactInfo, companyInfo } from "@/lib/constants";
import { Phone, Mail, MapPin } from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300" id="contact">
      <Container className="py-16">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-2">
            <div className="mb-4">
              <Logo variant="light" />
            </div>
            <p className="text-gray-400 text-sm mb-6">
              {siteConfig.description}
            </p>
            
            {/* Contact Info */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-sm">
                <MapPin size={16} className="text-indigo-400" />
                <span>{contactInfo.address}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone size={16} className="text-indigo-400" />
                <a href={`tel:${contactInfo.phone}`} className="hover:text-white transition-colors">
                  {contactInfo.phone}
                </a>
              </div>
              {contactInfo.email && (
                <div className="flex items-center gap-3 text-sm">
                  <Mail size={16} className="text-indigo-400" />
                  <a href={`mailto:${contactInfo.email}`} className="hover:text-white transition-colors">
                    {contactInfo.email}
                  </a>
                </div>
              )}
            </div>
            
            <div className="flex gap-4">
              {socialLinks.map((social) => {
                const Icon = getIcon(social.icon);
                return (
                  <Link
                    key={social.name}
                    href={social.href}
                    className="text-gray-400 hover:text-white transition-colors"
                    aria-label={social.name}
                  >
                    <Icon size={20} />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Link Columns */}
          <FooterLinkColumn title="Services" links={footerLinks.product} />
          <FooterLinkColumn title="Company" links={footerLinks.company} />
          <FooterLinkColumn title="Resources" links={footerLinks.resources} />
          <FooterLinkColumn title="Legal" links={footerLinks.legal} />
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-gray-400 text-sm">
              © {currentYear} {siteConfig.name}. All rights reserved.
            </p>
            <p className="text-gray-500 text-xs">
              {companyInfo.registration} • {companyInfo.location}
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
