'use client';

import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import styles from './KeduBusinessInquiry.module.css';

const WHATSAPP_NUMBER = '254115036535';

const EMPTY_REQUEST = {
  intent: 'quotation',
  item: '',
  brandModel: '',
  requirements: '',
  quantity: '1',
  accessories: '',
  warrantyQuestion: '',
  deliveryArea: '',
};

export default function KeduElectronics() {
  const [request, setRequest] = useState(EMPTY_REQUEST);
  const [draftUrl, setDraftUrl] = useState('');
  const [error, setError] = useState('');

  function updateField(event) {
    const { name, value } = event.target;
    setRequest((current) => ({ ...current, [name]: value }));
    setDraftUrl('');
    setError('');
  }

  function createDraft(event) {
    event.preventDefault();
    const quantity = Number(request.quantity);
    if (!request.item.trim()) {
      setError('Describe the product you are asking about.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Enter a whole-number quantity of at least 1.');
      return;
    }

    const intentLabel = request.intent === 'quotation' ? 'request a quotation' : 'make a product enquiry';
    const lines = [
      `Hello Kedu Electronics, I would like to ${intentLabel}.`,
      `Product requested: ${request.item.trim()}`,
      `Brand/model (if known): ${request.brandModel.trim() || 'Please advise'}`,
      `Requirements/specifications: ${request.requirements.trim() || 'Please discuss'}`,
      `Quantity: ${quantity}`,
      `Accessories: ${request.accessories.trim() || 'Not specified'}`,
      `Warranty question: ${request.warrantyQuestion.trim() || 'None specified'}`,
      `Preferred town/collection area: ${request.deliveryArea.trim() || 'To be discussed'}`,
      '',
      'This is an enquiry only, not an order. Please confirm actual product availability, price, warranty and delivery or collection terms.',
    ];
    setDraftUrl(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`);
    setError('');
  }

  return <section className={styles.section} aria-labelledby="electronics-title">
    <div className={styles.wrap}>
      <div className={styles.statusBanner} role="note">
        <ShieldCheck size={19} aria-hidden="true" />
        <div>
          <strong>Enquiry-only · catalogue not yet verified</strong>
          <span>Product models, brands, specifications, warranties, accessories, stock, prices and delivery terms are not published here. No product is currently offered for online purchase through this page.</span>
        </div>
      </div>

      <div className={styles.introGrid}>
        <div>
          <p className={styles.eyebrow}>KEDU ELECTRONICS</p>
          <h2 id="electronics-title">Tell us what you need.</h2>
          <p className={styles.intro}>Send a product question or quote request to the Kedu team. Share a model or requirements if you know them; if not, ask for guidance.</p>
          <div className={styles.readiness}>
            <span className={styles.readinessIcon}><CheckCircle2 size={17} /></span>
            <div><strong>What happens next</strong><p>The team can confirm the actual item, current price, stock, warranty and fulfilment options directly with you.</p></div>
          </div>
          <p className={styles.transactionNote}>Cart, checkout, online payment and order tracking will remain disabled until Kedu has verified catalogue and fulfilment details and connected the live order systems.</p>
        </div>

        <form className={styles.form} onSubmit={createDraft}>
          <div className={styles.formHead}>
            <span className={styles.formIcon}><MessageCircle size={19} /></span>
            <div><p className={styles.eyebrow}>START AN ENQUIRY</p><h3>Product or quotation request</h3></div>
          </div>

          <label className={styles.field}>I want to
            <select name="intent" value={request.intent} onChange={updateField}>
              <option value="quotation">Request a quotation</option>
              <option value="enquiry">Ask a product question</option>
            </select>
          </label>

          <label className={styles.field}>What product are you looking for? <span>Required</span>
            <input name="item" value={request.item} onChange={updateField} maxLength={120} required placeholder="Describe the item you need" />
          </label>

          <div className={styles.fieldRow}>
            <label className={styles.field}>Brand or model, if known
              <input name="brandModel" value={request.brandModel} onChange={updateField} maxLength={100} placeholder="Optional" />
            </label>
            <label className={styles.field}>Quantity
              <input name="quantity" type="number" min="1" step="1" value={request.quantity} onChange={updateField} required />
            </label>
          </div>

          <label className={styles.field}>Specifications or requirements
            <textarea name="requirements" value={request.requirements} onChange={updateField} maxLength={500} rows={3} placeholder="Optional details to help the team understand your request" />
          </label>

          <div className={styles.fieldRow}>
            <label className={styles.field}>Accessories or compatibility question
              <input name="accessories" value={request.accessories} onChange={updateField} maxLength={180} placeholder="Optional" />
            </label>
            <label className={styles.field}>Warranty question
              <input name="warrantyQuestion" value={request.warrantyQuestion} onChange={updateField} maxLength={180} placeholder="Optional" />
            </label>
          </div>

          <label className={styles.field}>Preferred town or collection area
            <input name="deliveryArea" value={request.deliveryArea} onChange={updateField} maxLength={100} placeholder="Town/area only · optional" />
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.submitButton} type="submit">Prepare WhatsApp enquiry <ArrowUpRight size={16} /></button>
          <p className={styles.privacyNote}>Your entries are used only to prepare a message in your browser. WhatsApp opens with a draft for you to review; nothing is sent until you press Send there. Do not include payment details or a full street address.</p>

          {draftUrl && <div className={styles.draftReady} role="status">
            <CheckCircle2 size={17} />
            <div><strong>Your enquiry draft is ready</strong><span>Review the details in WhatsApp and send them to Kedu when ready.</span><a href={draftUrl} target="_blank" rel="noreferrer">Review draft in WhatsApp <ArrowUpRight size={14} /></a></div>
          </div>}
        </form>
      </div>
    </div>
  </section>;
}
