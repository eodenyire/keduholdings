'use client';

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

const deliverySteps = [
  { number: '01', title: 'Understand the need', text: 'Clarify the users, business goal, existing environment, constraints and desired outcome.' },
  { number: '02', title: 'Define the scope', text: 'Agree the solution approach, deliverables, responsibilities, timeline and support expectations in writing.' },
  { number: '03', title: 'Build and integrate', text: 'Develop, configure or connect the agreed solution, with testing and progress reviews suited to the engagement.' },
  { number: '04', title: 'Deploy and support', text: 'Plan release, handover and any ongoing maintenance or managed support as part of the approved scope.' },
];

export default function KeduTechnologiesExperience() {
  return (
    <>
      <section className={styles.catalogue} id="tech-services" aria-labelledby="tech-services-title">
        <div className="wrap">
          <div className={styles.catalogueIntro}>
            <div>
              <span className={styles.eyebrow}><i /> Kedu Technologies · service catalogue</span>
              <h2 id="tech-services-title">Technology that moves your work forward.</h2>
            </div>
            <p>Across ten connected service divisions—from software, AI, cloud and cybersecurity to data, networking, digital experiences, managed IT, consulting and training—Kedu Technologies can help shape a solution around your needs. Services may be introduced in phases; current availability, scope, delivery plan and support terms are confirmed for each engagement.</p>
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
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.delivery} aria-labelledby="tech-delivery-title">
        <div className="wrap">
          <div className={styles.deliveryIntro}>
            <span className={styles.eyebrow}><i /> From brief to ongoing support</span>
            <h2 id="tech-delivery-title">A clear path from idea<br />to supported solution.</h2>
            <p>Projects are scoped before work begins. The proposal confirms deliverables, responsibilities, schedule, acceptance and any post-launch support.</p>
          </div>
          <div className={styles.steps}>
            {deliverySteps.map((step) => <article className={styles.step} key={step.number}>
              <span>{step.number}</span><h3>{step.title}</h3><p>{step.text}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section className={styles.separation} aria-label="Kedu Technologies and Quadritech distinction">
        <div className="wrap">
          <div className={styles.separationPanel}>
            <div className={styles.separationIcon}><Database size={20} /></div>
            <div><span className={styles.eyebrow}><i /> A Kedu Holdings business</span><h2>One group. A distinct venture.</h2><p>Kedu Technologies is Kedu Holdings’ technology, software and digital solutions business and can build or operate internal Kedu platforms such as Kedu OS. Those internal tools are distinct from this public service catalogue and are not presented here as client portals. Quadritech remains a separate technology venture; it is not another name for Kedu Technologies.</p></div>
          </div>
        </div>
      </section>

      <section className={styles.contact} id="tech-contact" aria-labelledby="tech-contact-title">
        <div className="wrap">
          <div className={styles.contactPanel}>
            <div className={styles.contactCopy}>
              <span className={styles.eyebrow}><i /> Project enquiries & client support</span>
              <h2 id="tech-contact-title">Tell us what you<br />need technology to do.</h2>
              <p>Start a conversation about a new build, cloud or security work, an existing project, or ongoing support. The team will review the request and confirm whether it fits Kedu Technologies’ current scope.</p>
              <small>These links open an unsent WhatsApp draft. No project is booked and no support ticket is created until you choose to send a request and Kedu confirms next steps.</small>
            </div>
            <div className={styles.contactActions}>
              <a href={makeEnquiryHref('a new technology project')} target="_blank" rel="noopener noreferrer"><span><Workflow size={18} /> New project enquiry</span><ArrowUpRight size={17} /></a>
              <a href={makeEnquiryHref('support or maintenance for an existing project')} target="_blank" rel="noopener noreferrer"><span><LifeBuoy size={18} /> Existing project support</span><ArrowUpRight size={17} /></a>
              <a href="tel:+254115036535"><span><Phone size={18} /> Call Kedu Holdings</span><ArrowRight size={17} /></a>
              <p>Service availability, response times, pricing and support levels are confirmed directly for each request.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
