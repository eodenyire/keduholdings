'use client';

import { useState } from 'react';
import {
  ArrowRight, ArrowUpRight, Bot, Building2, CloudCog, Code2, Compass, Database,
  GraduationCap, LifeBuoy, Monitor, Phone, ShieldCheck, Wifi, Workflow,
} from 'lucide-react';
import styles from './KeduTechnologiesExperience.module.css';

const whatsappNumber = '254115036535';
const makeEnquiryHref = (topic) => `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hello Kedu Technologies. I would like to discuss ${topic}. Please advise the next steps and the information needed to scope this request. This is an enquiry only; no service or support ticket is submitted automatically.`)}`;

const serviceAreas = [
  {
    number: '01', icon: Code2, title: 'Software engineering & application development',
    summary: 'Get software designed, built, deployed and maintained around the way your organisation works.',
    services: [
      'Custom business software, web applications and portals',
      'Mobile applications and e-commerce platforms',
      'ERP, CRM and workflow systems',
      'API development, systems integration and database design',
      'Application modernisation, maintenance and support',
    ],
    outcome: 'Software that fits the job and can be supported beyond launch.',
  },
  {
    number: '02', icon: Bot, title: 'Artificial intelligence & automation',
    summary: 'Use applied AI and automation to reduce repetitive work and support better decisions.',
    services: [
      'AI strategy and implementation; generative AI assistants and agents',
      'Machine learning, predictive analytics and natural language processing',
      'Document intelligence, optical character recognition (OCR) and extraction',
      'Intelligent workflow automation and AI integration into existing applications',
    ],
    outcome: 'Automate repetitive work and make better-informed decisions with AI.',
  },
  {
    number: '03', icon: CloudCog, title: 'Cloud, infrastructure & platform engineering',
    summary: 'Plan, migrate and operate technology foundations for reliability and growth.',
    services: [
      'Cloud architecture and migration across AWS, Azure and Google Cloud',
      'Private and hybrid cloud, server and virtualisation management',
      'Containers, Kubernetes, DevOps, CI/CD and infrastructure as code',
      'Backup, disaster recovery, monitoring and reliability engineering',
    ],
    outcome: 'Reliable, scalable infrastructure designed around the agreed requirements.',
  },
  {
    number: '04', icon: ShieldCheck, title: 'Cybersecurity & information security',
    summary: 'Help protect business systems, infrastructure, people and information.',
    services: [
      'Security assessments and vulnerability management',
      'Identity and access management; endpoint, network and cloud security',
      'Security monitoring and incident-response planning',
      'Security awareness, data-protection governance and business continuity',
    ],
    outcome: 'A clearer view of security risks, controls and response priorities.',
  },
  {
    number: '05', icon: Database, title: 'Data engineering, analytics & data science',
    summary: 'Connect fragmented data and shape it into dependable information for teams and decision-makers.',
    services: [
      'Data architecture, integration and pipeline engineering',
      'Data warehouses, lakehouses and real-time data processing',
      'Business intelligence, executive dashboards and data visualisation',
      'Data governance, quality and platform engineering',
      'Predictive modelling, risk analytics and financial analytics',
    ],
    outcome: 'Turn fragmented business data into reliable information and intelligence.',
  },
  {
    number: '06', icon: Wifi, title: 'Networking & telecommunications',
    summary: 'Plan and support secure, dependable connectivity across offices, branches and remote locations.',
    services: [
      'LAN, WAN and Wi-Fi deployment; structured cabling',
      'Router and switch installation; firewall configuration',
      'VPNs and secure connectivity; network monitoring',
      'VoIP, business communication and wireless infrastructure',
      'Network troubleshooting and support',
    ],
    outcome: 'Reliable connectivity across offices, branches and remote locations.',
  },
  {
    number: '07', icon: Monitor, title: 'Digital experiences & web solutions',
    summary: 'Create and maintain digital experiences that help organisations establish and grow their presence.',
    services: [
      'Corporate and e-commerce websites',
      'Customer and employee portals; progressive web applications',
      'UI/UX design and digital content management',
      'Web hosting and domain services',
      'Search engine optimisation and website maintenance',
    ],
    outcome: 'Establish and grow a professional digital presence.',
  },
  {
    number: '08', icon: LifeBuoy, title: 'IT support & managed technology services',
    summary: 'Provide practical day-to-day technology support and maintenance, scoped to an organisation’s needs.',
    services: [
      'IT helpdesk; remote and onsite support',
      'Computer maintenance and repair; hardware installation',
      'Software installation and IT asset management',
      'Preventive maintenance; server and application support',
      'Monthly managed IT service contracts',
    ],
    outcome: 'Have a dependable technology team without necessarily employing a full internal IT department.',
  },
  {
    number: '09', icon: Compass, title: 'Technology consulting & digital transformation',
    summary: 'Make informed technology choices and plan how to put them into practice.',
    services: [
      'IT strategy, enterprise architecture and technology assessments',
      'Digital transformation roadmaps and IT project management',
      'Systems selection and implementation',
      'Technology procurement advisory',
      'Business process automation; technology governance and risk advisory',
    ],
    outcome: 'Know what technology to invest in, why and how to implement it.',
  },
  {
    number: '10', icon: GraduationCap, title: 'Technology training & capacity building',
    summary: 'Build practical technology knowledge through training, workshops and mentoring.',
    services: [
      'Software development; data engineering and analytics training',
      'AI, machine learning, cloud and DevOps training',
      'Cybersecurity awareness and digital literacy',
      'Corporate technology workshops',
      'Technical mentoring and professional development',
    ],
    outcome: 'Develop technology skills within individuals and organisations.',
  },
];

const divisionPricing = {
  '01': 'Custom projects are quoted by scope; fixed package rates apply only after deliverables and pricing are approved.',
  '02': 'AI discovery and implementation are scoped quotes; recurring access or hosting is quoted where offered.',
  '03': 'Migration and setup are quoted projects; cloud usage and managed operations are priced by agreed resources.',
  '04': 'Assessments are scoped engagements; ongoing monitoring or protection is priced under a recurring agreement.',
  '05': 'Data implementation is quoted by sources and deliverables; ongoing platform management may be recurring.',
  '06': 'Site survey, equipment and installation are quoted; monitoring and support can be recurring.',
  '07': 'Custom sites, portals and renewals use written quotes; any fixed-price package must show its approved KES price and inclusions.',
  '08': 'Monthly or annual support plans are quoted by users, devices, locations and agreed service levels.',
  '09': 'Approved workshops or assessments may use a fixed fee; advisory and transformation work is scoped.',
  '10': 'Training is quoted by cohort or session after confirming topics, participant count, duration and format.',
};

const commercialOffers = [
  {
    letter: 'A', icon: Monitor, title: 'Ready-to-buy digital products',
    summary: 'Only named offers that have passed customer-readiness checks should appear in the purchasable catalogue.',
    items: [
      'Business website packages with confirmed delivery capacity',
      'Hosting, domain registration and business email where availability is confirmed',
      'Named POS, inventory and management software only after release checks',
      'AI, analytics and security products only with confirmed support and service terms',
    ],
    pricing: 'Availability and approved KES pricing are confirmed before an order is accepted.',
  },
  {
    letter: 'B', icon: Workflow, title: 'Professional technology services',
    summary: 'Defined deliverables for implementation, engineering and advisory work.',
    items: [
      'Website and e-commerce implementation',
      'Mobile applications and database development',
      'Cloud migration and data warehouse implementation',
      'AI chatbots, automation, network installation, security assessments and IT support',
    ],
    pricing: 'A written quote sets the scope, deliverables, schedule and support terms.',
  },
  {
    letter: 'C', icon: CloudCog, title: 'Recurring subscriptions',
    summary: 'Ongoing technology services with clear renewal and service terms.',
    items: [
      'Hosting, domain renewals and business email',
      'Cloud management and managed IT support',
      'Application maintenance and security monitoring',
      'Software licences, data platform management and AI assistant access',
    ],
    pricing: 'Monthly or annual fees, service limits, renewals and support levels are confirmed per plan.',
  },
  {
    letter: 'D', icon: Building2, title: 'Hardware and technology procurement',
    summary: 'Business equipment supplied with the professional services a deployment requires.',
    items: [
      'Computers and workstations; servers and storage',
      'Routers, switches and networking accessories',
      'Software licences and business peripherals',
      'Infrastructure equipment with installation and configuration options',
    ],
    pricing: 'Itemised quote for equipment and agreed installation or support. Consumer electronics remain under Kedu Electronics.',
  },
];

const revenueModels = [
  { name: 'Fixed-price projects', detail: 'Website or mobile application packages with a defined scope and displayed approved KES price.' },
  { name: 'Custom quotations', detail: 'Enterprise platforms and integrations priced in a written proposal after discovery.' },
  { name: 'Monthly subscriptions', detail: 'Hosting, software access and managed IT with clear limits and service terms.' },
  { name: 'Annual subscriptions', detail: 'Software licences and support with stated renewal terms.' },
  { name: 'Retainer contracts', detail: 'Ongoing development and technical advisory with defined capacity.' },
  { name: 'Usage-based billing', detail: 'API, cloud and AI usage with disclosed units, rates and limits.' },
  { name: 'Hardware margins', detail: 'Equipment itemised separately from installation and support.' },
  { name: 'Training fees', detail: 'Corporate and individual training priced by cohort or session.' },
  { name: 'Support contracts', detail: 'Application and infrastructure maintenance under agreed service levels.' },
  { name: 'Implementation fees', detail: 'ERP, CRM and cloud deployment tied to agreed deliverables.' },
];

const productOpportunities = [
  { name: 'Kedu OS', description: 'Integrated group business operating system; planned as Kedu’s internal flagship first.' },
  { name: 'Kedu ERP', description: 'Enterprise and SME resource management.' },
  { name: 'Kedu POS', description: 'Retail and hospitality point of sale.' },
  { name: 'Kedu Commerce', description: 'E-commerce and digital storefront platform.' },
  { name: 'Kedu CRM', description: 'Customer relationship management.' },
  { name: 'Kedu HR', description: 'Workforce and people management.' },
  { name: 'Kedu Finance', description: 'Business financial management.' },
  { name: 'Kedu Intelligence', description: 'Business analytics and AI decision support.' },
  { name: 'Kedu Integrations', description: 'API and integration management.' },
  { name: 'Kedu AI', description: 'Business AI assistants and automation.' },
  { name: 'Kedu Cloud', description: 'Hosting and managed infrastructure offerings.' },
  { name: 'Kedu Secure', description: 'Security monitoring and governance solutions.' },
];

const deliverySteps = [
  { number: '01', title: 'Lead and enquiry', text: 'Describe the business problem and receive a reference for the submitted enquiry.' },
  { number: '02', title: 'Discovery and assessment', text: 'Clarify users, systems, constraints, risks and technical requirements.' },
  { number: '03', title: 'Proposal and quotation', text: 'Review the agreed scope, deliverables, pricing, timeline, assumptions and support terms.' },
  { number: '04', title: 'Contract and initial payment', text: 'Confirm the agreement and any deposit directly with Kedu before work begins.' },
  { number: '05', title: 'Project execution', text: 'Build and test against the approved plan, with progress reviews and documented decisions.' },
  { number: '06', title: 'Customer review and acceptance', text: 'Review demonstrations, request agreed changes and record acceptance.' },
  { number: '07', title: 'Deployment and handover', text: 'Plan release, training, documentation and secure credential transfer.' },
  { number: '08', title: 'Ongoing support', text: 'Agree maintenance, monitoring, renewals and service levels for continuing support.' },
];

export default function KeduTechnologiesExperience() {
  const [formFeedback, setFormFeedback] = useState('');
  const [requestReference, setRequestReference] = useState('');
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConsultationSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: data.get('name'),
      organisation: data.get('organisation'),
      phone: data.get('phone'),
      email: data.get('email'),
      requestType: data.get('requestType'),
      division: data.get('division'),
      preferredWindow: data.get('preferredWindow'),
      details: data.get('details'),
      consent: data.get('consent') === 'on',
      website: data.get('website'),
    };

    setIsSubmitting(true);
    setFormFeedback('');
    setRequestReference('');
    setFeedbackIsError(false);
    try {
      const response = await fetch('/api/technologies/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'We could not save your enquiry. Please try again.');
      if (!/^KT-[A-F0-9]{8}$/.test(result.requestReference || '')) {
        throw new Error('We could not confirm a saved reference. Please contact Kedu Technologies before resubmitting.');
      }
      setRequestReference(result.requestReference);
      setFormFeedback('Your enquiry has been received. Kedu Technologies will review it and follow up using the contact details you provided. Keep this reference when contacting the team.');
      form.reset();
    } catch (error) {
      setFeedbackIsError(true);
      setFormFeedback(error instanceof Error ? error.message : 'We could not save your enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section className={styles.catalogue} id="tech-services" aria-labelledby="tech-services-title">
        <div className="wrap">
          <div className={styles.catalogueIntro}>
            <div>
              <span className={styles.eyebrow}><i /> Kedu Technologies · service catalogue</span>
              <h2 id="tech-services-title">Engineering technology.<br />Enabling possibilities.</h2>
              <a className={styles.portalPlanLink} href="#tech-client-portal">Client portal · planned <ArrowRight size={14} /></a>
            </div>
            <p>We take on work after discovery confirms technical fit, scope and delivery capacity. Customers receive an agreed plan, pricing model, timeline and support terms before commitment.</p>
          </div>
          <div className={styles.audienceStrip}>
            <div className={styles.audienceLabel}><Building2 size={17} /><strong>Who we work with</strong></div>
            <div className={styles.audiences}><span>Individuals</span><span>Small businesses</span><span>Enterprises</span><span>Institutions</span></div>
            <p>This is a capability portfolio that can grow in phases; current service availability and delivery capacity are confirmed for each engagement.</p>
          </div>
          <div className={styles.serviceGrid}>
            {serviceAreas.map(({ number, icon: Icon, title, summary, services, outcome }) => (
              <article className={styles.serviceCard} key={number}>
                <div className={styles.cardTop}><span className={styles.cardIcon}><Icon size={20} /></span><span className={styles.cardNumber}>{number}</span></div>
                <h3>{title}</h3>
                <p className={styles.serviceSummary}>{summary}</p>
                <ul>{services.map((service) => <li key={service}>{service}</li>)}</ul>
                <div className={styles.outcome}><span>Customer outcome</span><strong>{outcome}</strong></div>
                <div className={styles.pricingBasis}><span>Pricing approach</span><strong>{divisionPricing[number]}</strong></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.commercial} id="tech-products" aria-labelledby="tech-products-title">
        <div className="wrap">
          <div className={styles.commercialIntro}>
            <span className={styles.eyebrow}><i /> Products, services &amp; commercial models</span>
            <h2 id="tech-products-title">Choose how to work with Kedu.</h2>
            <p>Discuss approved service packages, commission a project, subscribe to an available service or request business technology procurement. Proposed Kedu software products are shown separately as roadmap concepts, not as purchasable products.</p>
          </div>
          <div className={styles.commercialGrid}>
            {commercialOffers.map(({ letter, icon: Icon, title, summary, items, pricing }) => (
              <article className={styles.commercialCard} key={letter}>
                <div className={styles.commercialTop}><span className={styles.cardIcon}><Icon size={20} /></span><span>{letter}</span></div>
                <h3>{title}</h3>
                <p>{summary}</p>
                <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
                <div className={styles.commercialPricing}><span>How pricing works</span><strong>{pricing}</strong></div>
                <a href="#tech-contact">Ask about this category <ArrowRight size={15} /></a>
              </article>
            ))}
          </div>
          <div className={styles.revenueSection}>
            <div className={styles.revenueIntro}>
              <h3>Know the pricing model before you commit.</h3>
              <p>Each offer must state how it is priced, what is included and what terms apply. Complex enterprise work uses a written quotation.</p>
            </div>
            <div className={styles.revenueGrid}>
              {revenueModels.map(({ name, detail }) => (
                <article className={styles.revenueCard} key={name}>
                  <h4>{name}</h4>
                  <p>{detail}</p>
                </article>
              ))}
            </div>
          </div>
          <p className={styles.commercialNote}>This page does not currently list a fixed-price package. When a package is approved, its exact KES price and inclusions must be shown before acceptance. Enterprise work uses written quotes; subscriptions state their fees, term, limits and renewals. This page does not take payment or confirm an order.</p>
          <a className={styles.brochureLink} href="/files/kedu-technologies-corporate-brochure.pdf" target="_blank" rel="noopener noreferrer"><span>Download the Kedu Technologies corporate brochure</span><ArrowUpRight size={17} /></a>
        </div>
      </section>

      <section className={styles.productRoadmap} id="tech-product-roadmap" aria-labelledby="tech-product-roadmap-title">
        <div className="wrap">
          <div className={styles.commercialIntro}>
            <span className={styles.eyebrow}><i /> Proposed product opportunities</span>
            <h2 id="tech-product-roadmap-title">Building products when they are ready.</h2>
            <p>Kedu Technologies plans to develop its own software products over time. The concepts below are not existing or purchasable products. Kedu OS is intended to start as an internal Kedu Holdings platform; selected modules may be considered for external customers only after they are stable and ready for support.</p>
          </div>
          <div className={styles.roadmapGrid}>
            {productOpportunities.map(({ name, description }) => (
              <article className={styles.roadmapCard} key={name}>
                <h3>{name}</h3>
                <p>{description}</p>
                <span className={styles.roadmapStatus}>Proposed concept · Not available for purchase</span>
              </article>
            ))}
          </div>
          <p className={styles.roadmapNote}>A product will be listed for purchase only after it is built, tested, documented, supported, priced and approved for customer use. Kedu Integrations is a proposed software product concept, distinct from Kedu Connect’s satellite-internet and community Wi-Fi service.</p>
        </div>
      </section>

      <section className={styles.delivery} aria-labelledby="tech-delivery-title">
        <div className="wrap">
          <div className={styles.deliveryIntro}>
            <span className={styles.eyebrow}><i /> From brief to ongoing support</span>
            <h2 id="tech-delivery-title">A clear path from idea<br />to supported solution.</h2>
            <p>Custom projects move through agreed discovery, proposal, delivery and handover stages. Enquiries receive a reference; proposals, agreements, payments and ongoing support are confirmed directly with Kedu.</p>
          </div>
          <div className={styles.steps}>
            {deliverySteps.map((step) => <article className={styles.step} key={step.number}>
              <span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p>
            </article>)}
          </div>
          <aside className={styles.clientPortalNotice} id="tech-client-portal" aria-labelledby="tech-client-portal-title">
            <div>
              <span className={styles.eyebrow}><i /> Client portal · planned</span>
              <h3 id="tech-client-portal-title">A separate workspace for every project.</h3>
            </div>
            <div>
              <p>When launched, each project workspace will give authorised participants access to milestones, documents, approvals, financial records and project communication. The client portal is a later phase and is not live yet. Enquiries are open without an account.</p>
              <a href="#tech-contact">Submit an enquiry without an account <ArrowRight size={15} /></a>
            </div>
          </aside>
        </div>
      </section>

      <section className={styles.separation} aria-label="Kedu Technologies and Quadritech distinction">
        <div className="wrap">
          <div className={styles.separationPanel}>
            <div className={styles.separationIcon}><Database size={20} /></div>
            <div><span className={styles.eyebrow}><i /> A Kedu Holdings business</span><h2>One group. A distinct venture.</h2><p>Kedu Technologies is the technology business of Kedu Holdings and is intended to manage its own operations through Kedu OS as the internal platform is developed. Kedu OS is an internal-first roadmap, not a production system or the customer portal. Quadritech remains a separate technology venture; it is not another name for Kedu Technologies.</p></div>
          </div>
        </div>
      </section>

      <section className={styles.contact} id="tech-contact" aria-labelledby="tech-contact-title">
        <div className="wrap">
          <div className={styles.contactPanel}>
            <div className={styles.contactCopy}>
              <span className={styles.eyebrow}><i /> Project enquiries &amp; consultation requests</span>
              <h2 id="tech-contact-title">Tell us what you<br />need technology to do.</h2>
              <p>Choose a service division and share a short brief. Submit it without creating an account and receive an enquiry reference for follow-up.</p>
              <small>Your contact details are used to review and respond to this enquiry. Do not include passwords, access keys or sensitive security information.</small>
            </div>
            <div className={styles.contactRight}>
              <form className={styles.consultationForm} onSubmit={handleConsultationSubmit}>
                <div className={styles.formGrid}>
                  <label className={styles.formField}>Full name<input name="name" type="text" autoComplete="name" required maxLength={100} /></label>
                  <label className={styles.formField}>Organisation <span>(optional)</span><input name="organisation" type="text" autoComplete="organization" maxLength={120} /></label>
                  <label className={styles.formField}>Mobile / WhatsApp<input name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="e.g. 0115 036 535" /></label>
                  <label className={styles.formField}>Email <span>(optional)</span><input name="email" type="email" autoComplete="email" maxLength={160} /></label>
                  <label className={styles.formField}>What do you need?<select name="requestType" required defaultValue=""><option value="" disabled>Select an enquiry type</option><option>Digital product or package</option><option>Professional service</option><option>Recurring subscription</option><option>Hardware procurement</option><option>Consultation or advice</option><option>Support for an existing project</option></select></label>
                  <label className={styles.formField}>Service division<select name="division" required defaultValue=""><option value="" disabled>Select a division</option>{serviceAreas.map(({ number, title }) => <option key={number}>{title}</option>)}</select></label>
                  <label className={styles.formField}>Preferred consultation date or time <span>(optional)</span><input name="preferredWindow" type="text" maxLength={100} placeholder="e.g. weekday morning" /></label>
                  <label className={`${styles.formField} ${styles.formFieldWide}`}>Briefly describe your request<textarea name="details" required rows={4} maxLength={1200} placeholder="Your goal, key requirements and any relevant timing." /></label>
                </div>
                <div className={styles.formHoneypot} aria-hidden="true"><label>Leave this field blank<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label></div>
                <label className={styles.formConsent}><input name="consent" type="checkbox" required /> I agree that Kedu Technologies may use these contact and project details to review and respond to my enquiry.</label>
                <button className={styles.formSubmit} type="submit" disabled={isSubmitting}>{isSubmitting ? 'Submitting enquiry…' : 'Submit enquiry and get a reference'} <ArrowUpRight size={17} /></button>
                <div className={`${styles.formFeedback} ${feedbackIsError ? styles.formFeedbackError : ''}`} role={feedbackIsError ? 'alert' : 'status'} aria-live={feedbackIsError ? 'assertive' : 'polite'}>
                  {formFeedback}
                  {requestReference && <strong>Enquiry reference: <span>{requestReference}</span></strong>}
                </div>
              </form>
              <div className={styles.contactActions}>
                <a href={makeEnquiryHref('support or maintenance for an existing project')} target="_blank" rel="noopener noreferrer"><span><LifeBuoy size={18} /> Existing project support</span><ArrowUpRight size={17} /></a>
                <a href="tel:+254115036535"><span><Phone size={18} /> Call Kedu Holdings</span><ArrowRight size={17} /></a>
                <p>Service scope, price, schedule and support levels are confirmed directly for each request.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
