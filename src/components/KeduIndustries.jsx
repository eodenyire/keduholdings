import Image from 'next/image';
import {
  ArrowRight, ArrowUpRight, Boxes, Check, Droplets, Factory, Flame,
  Hammer, Recycle, ShieldCheck, Sparkles, Zap,
} from 'lucide-react';
import styles from './KeduIndustries.module.css';

const capabilities = [
  {
    number: '01',
    eyebrow: 'CONSTRUCTION MATERIALS & EQUIPMENT',
    title: 'Make the building essentials.',
    image: '/images/kedu-industries-concrete-blocks.webp',
    imageAlt: 'Illustrative stock photo of concrete block making; not a Kedu facility or product.',
    icon: Boxes,
    description: 'Future product ideas include ballast and aggregates, bricks, blocks and equipment that could support making construction items.',
    tags: ['Ballast & aggregates', 'Bricks & blocks', 'Production equipment'],
  },
  {
    number: '02',
    eyebrow: 'WORKSHOP & FABRICATION',
    title: 'Doors, windows and fitted work.',
    image: '/images/kedu-industries-fabrication.webp',
    imageAlt: 'Illustrative stock photo of welders in an unrelated workshop; not Kedu staff or premises.',
    icon: Hammer,
    description: 'A workshop concept for doors, windows and related fitted items. Materials, sizes, finishes, installation and lead times remain to be defined.',
    tags: ['Doors & windows', 'Frames & fittings', 'Workshop-made items'],
  },
  {
    number: '03',
    eyebrow: 'HOUSEHOLD CLEANING PRODUCTS',
    title: 'Everyday cleaning, made responsibly.',
    image: '/images/kedu-industries-soap-production.webp',
    imageAlt: 'Illustrative stock photo of soap production in an unrelated facility; not a Kedu product or factory.',
    icon: Droplets,
    description: 'Potential concepts include bar soap, liquid soap, detergents and bleach or disinfectant products. Formulations, testing, labels and approvals are not confirmed.',
    tags: ['Bar soap', 'Liquid soap & detergents', 'Bleach / disinfectant concepts'],
  },
  {
    number: '04',
    eyebrow: 'CIRCULAR MATERIALS & FUTURE ENERGY',
    title: 'Explore resource recovery carefully.',
    image: '/images/kedu-industries-material-recovery.webp',
    imageAlt: 'Illustrative stock photo of recycled plastic material; not Kedu material or operations.',
    icon: Recycle,
    description: 'Alternative charcoal or solid-fuel ideas and recycling routes are concepts only. Plastic and end-of-life tyre pyrolysis would require feasibility, environmental and safety review before any decision to proceed.',
    tags: ['Alternative-fuel concept', 'Materials recovery', 'Pyrolysis under assessment'],
  },
];

const readinessSteps = [
  {
    number: '01',
    title: 'Confirm the foundations',
    text: 'Select a site, identify reliable inputs, define equipment needs and test whether the operating model is feasible.',
    icon: Factory,
  },
  {
    number: '02',
    title: 'Validate safety and quality',
    text: 'Complete the relevant engineering, environmental, worker-safety, product-testing and approval work before launch.',
    icon: ShieldCheck,
  },
  {
    number: '03',
    title: 'Publish real supply details',
    text: 'Only confirmed specifications, packaging, production capacity, prices and fulfilment terms should become customer offers.',
    icon: Check,
  },
];

const interestMessage = encodeURIComponent(
  'Hello Kedu Holdings, I would like to discuss a future Kedu Industries manufacturing capability. Please share verified updates when available.',
);
const interestUrl = `https://wa.me/254115036535?text=${interestMessage}`;

export default function KeduIndustries() {
  return (
    <div className={styles.page}>
      <section className={styles.overview} id="industry-vision" aria-labelledby="industry-vision-title">
        <div className={styles.wrap}>
          <div className={styles.notice} role="note">
            <ShieldCheck size={21} aria-hidden="true" />
            <div>
              <strong>Planning-stage manufacturing vision · not a live product catalogue</strong>
              <p>No factory site, production line, equipment, capacity, specifications, prices, certifications or active products have been confirmed. These cards describe intended areas to explore, not current Kedu operations.</p>
            </div>
          </div>

          <div className={styles.introGrid}>
            <div className={styles.introCopy}>
              <p className={styles.eyebrow}>KEDU INDUSTRIES · FUTURE MANUFACTURING</p>
              <h2 id="industry-vision-title">Turn practical ideas<br />into <em>useful things.</em></h2>
              <p className={styles.lead}>Kedu Industries is envisioned as the group’s manufacturing and processing platform: building capability across construction inputs, workshop-made products, household cleaning and carefully assessed resource-recovery ideas.</p>
              <p>The goal is to shape these opportunities into responsible, testable product lines over time. The intended range and operating model still need to be designed and validated.</p>
              <a className={styles.textLink} href="#industry-capabilities">Explore the planned capability map <ArrowRight size={16} /></a>
            </div>

            <aside className={styles.visionPanel} aria-label="Kedu Industries planning principles">
              <div className={styles.visionPanelHead}><span><Sparkles size={18} /></span><div><small>THE DIRECTION</small><strong>Build with purpose.</strong></div></div>
              <ul>
                <li><Check size={16} /><span>Start with real local needs and verified inputs.</span></li>
                <li><Check size={16} /><span>Design around safety, quality and environmental responsibility.</span></li>
                <li><Check size={16} /><span>Open customer sales only when products and fulfilment are confirmed.</span></li>
              </ul>
              <div className={styles.headquarters}><span>GROUP HEADQUARTERS</span><strong>Chala Town, Taveta</strong><small>No manufacturing site is confirmed.</small></div>
            </aside>
          </div>
        </div>
      </section>

      <section className={styles.capabilities} id="industry-capabilities" aria-labelledby="capabilities-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>A FUTURE CAPABILITY MAP</p><h3 id="capabilities-title">Four areas to <em>develop.</em></h3></div>
            <p>Illustrative stock imagery is used to make the ideas tangible. None of the photos show Kedu staff, premises, equipment or finished products.</p>
          </div>

          <div className={styles.cardGrid}>
            {capabilities.map(({ number, eyebrow, title, image, imageAlt, icon: Icon, description, tags }) => (
              <article className={styles.capabilityCard} key={number}>
                <div className={styles.cardImage}>
                  <Image src={image} alt={imageAlt} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 560px" />
                  <span className={styles.imageLabel}>Illustrative stock photo · not Kedu</span>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardTopline}><span>{number}</span><small>{eyebrow}</small></div>
                  <div className={styles.cardTitle}><span><Icon size={20} /></span><h4>{title}</h4></div>
                  <p>{description}</p>
                  <div className={styles.tagList}>{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.energySection} aria-labelledby="energy-title">
        <div className={styles.wrap}>
          <div className={styles.energyCard}>
            <div className={styles.energyIcon}><Zap size={24} aria-hidden="true" /><Flame size={19} aria-hidden="true" /></div>
            <div className={styles.energyCopy}>
              <p className={styles.energyEyebrow}>KEDU ENERGY · FUTURE DIVISION WITHIN KEDU INDUSTRIES</p>
              <h3 id="energy-title">Energy ideas begin with evidence.</h3>
              <p>Kedu Energy is planned to emerge from the Industries division. Alternative charcoal or solid-fuel products and plastic or end-of-life tyre pyrolysis are ideas for assessment—not confirmed technologies, environmental outcomes, services or products for sale.</p>
              <div className={styles.energyTags}><span><Flame size={14} /> Fuel alternatives · concept</span><span><Recycle size={14} /> Pyrolysis · feasibility stage</span></div>
            </div>
            <div className={styles.energySeal}><span>01</span><small>PLAN<br />THEN<br />VALIDATE</small></div>
          </div>
          <div className={styles.caution}>
            <ShieldCheck size={18} aria-hidden="true" />
            <p><strong>Claims come after proof.</strong> “Eco-friendly” or lower-impact claims should not be made until feedstock, emissions, product performance and end-of-life impacts have been assessed. No plastic or tyre processing is represented as operating here.</p>
          </div>
        </div>
      </section>

      <section className={styles.readiness} aria-labelledby="readiness-title">
        <div className={styles.wrap}>
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>BEFORE A CUSTOMER OFFER</p><h3 id="readiness-title">Plan it. Prove it.<br /><em>Then publish it.</em></h3></div>
            <p>Manufacturing only becomes a real customer offer after the site, process, safety controls, quality and fulfilment are understood.</p>
          </div>
          <div className={styles.readinessGrid}>
            {readinessSteps.map(({ number, title, text, icon: Icon }) => (
              <article className={styles.readinessCard} key={number}>
                <div className={styles.readinessNumber}>{number}</div><span className={styles.readinessIcon}><Icon size={18} /></span>
                <h4>{title}</h4><p>{text}</p>
              </article>
            ))}
          </div>
          <p className={styles.noCommerce}><ShieldCheck size={16} /> No catalogue prices, stock, quotations, cart, orders or payments are enabled for Kedu Industries at this stage.</p>
        </div>
      </section>

      <section className={styles.enquiry} aria-labelledby="industry-enquiry-title">
        <div className={styles.wrap}>
          <div className={styles.enquiryCard}>
            <div><p className={styles.eyebrow}>FUTURE INDUSTRY ENQUIRY</p><h3 id="industry-enquiry-title">Interested in a capability<br /><em>we’re exploring?</em></h3><p>Open a WhatsApp draft to discuss an idea or request future updates. Nothing is sent until you review and send the message yourself.</p></div>
            <a className={styles.enquiryButton} href={interestUrl} target="_blank" rel="noreferrer">Discuss a future capability <ArrowUpRight size={17} /></a>
          </div>
          <div className={styles.footerNote}><span><Factory size={15} /> Kedu Industries · planning-stage portfolio</span><a href="tel:+254115036535">Call Kedu · 0115 036 535</a></div>
        </div>
      </section>
    </div>
  );
}
