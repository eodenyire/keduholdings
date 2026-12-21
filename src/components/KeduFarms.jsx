'use client';

import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, MessageCircle, ShieldCheck } from 'lucide-react';
import styles from './KeduBusinessInquiry.module.css';
import KeduStorefront from './KeduStorefront';

const WHATSAPP_NUMBER = '254115036535';

const EMPTY_REQUEST = {
  enquiryType: 'produce',
  produce: '',
  quantity: '',
  timing: '',
  specifications: '',
  supplyMode: 'not-specified',
  deliveryArea: '',
};

export default function KeduFarms() {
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
    if (!request.produce.trim()) {
      setError('Describe the produce or farm-related enquiry.');
      return;
    }

    const enquiryLabel = request.enquiryType === 'partnership' ? 'ask about a farm or partnership enquiry' : 'ask about produce supply';
    const supplyLabel = request.supplyMode === 'retail' ? 'Retail quantity' : request.supplyMode === 'wholesale' ? 'Wholesale quantity' : request.supplyMode === 'bulk' ? 'Bulk supply' : 'To be discussed';
    const lines = [
      `Hello Kedu Farms, I would like to ${enquiryLabel}.`,
      `Produce or topic: ${request.produce.trim()}`,
      `Supply interest: ${supplyLabel}`,
      `Estimated quantity and unit: ${request.quantity.trim() || 'To be discussed'}`,
      `Timing: ${request.timing.trim() || 'Flexible / to be discussed'}`,
      `Grade, packaging or other requirements: ${request.specifications.trim() || 'None specified'}`,
      `Preferred town/collection area: ${request.deliveryArea.trim() || 'To be discussed'}`,
      '',
      'This is an enquiry only, not an order. Please confirm whether this produce or service is actually available, including harvest timing, quality, quantity, price and delivery or collection terms.',
    ];
    setDraftUrl(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`);
    setError('');
  }

  return <>
    <KeduStorefront businessSlug="kedu-farms" businessName="Kedu Farms" />
    <section className={styles.section} id="farms-enquiry" aria-labelledby="farms-title">
      <div className={styles.wrap}>
        <div className={styles.statusBanner} role="note">
          <ShieldCheck size={19} aria-hidden="true" />
          <div>
            <strong>Actual farm availability · confirm directly</strong>
            <span>Three farms are noted in the Kedu portfolio. Their locations, crops, harvest windows, current quantities, grades and pack sizes, prices and fulfilment terms remain unverified. Everything in the sample catalogue above is fictional and is not a statement of farm production or stock.</span>
          </div>
        </div>

        <div className={styles.introGrid}>
          <div>
            <p className={styles.eyebrow}>KEDU FARMS · REAL SUPPLY ENQUIRIES</p>
            <h2 id="farms-title">Ask what is actually available.</h2>
            <p className={styles.intro}>Looking for produce shown in the sample catalogue—or another crop or farm-related supply? Tell the team what you need so they can confirm current availability and discuss wholesale, retail, bulk, collection or delivery terms.</p>
            <div className={styles.readiness}>
              <span className={styles.readinessIcon}><CheckCircle2 size={17} /></span>
              <div><strong>Availability is confirmed directly</strong><p>This enquiry does not reserve produce or guarantee a crop, harvest date, quantity, grade, price or delivery.</p></div>
            </div>
            <p className={styles.transactionNote}>The catalogue above is a fictional ordering prototype only. It cannot submit a real farm order, check stock, contact a farm, request payment or reserve produce. Use this enquiry to ask Kedu about verified supply.</p>
          </div>

          <form className={styles.form} onSubmit={createDraft}>
            <div className={styles.formHead}>
              <span className={styles.formIcon}><MessageCircle size={19} /></span>
              <div><p className={styles.eyebrow}>START AN ENQUIRY</p><h3>Ask about produce or supply</h3></div>
            </div>

            <label className={styles.field}>Enquiry type
              <select name="enquiryType" value={request.enquiryType} onChange={updateField}>
                <option value="produce">Produce supply</option>
                <option value="partnership">Farm or partnership question</option>
              </select>
            </label>

            <label className={styles.field}>What produce or topic are you asking about? <span>Required</span>
              <input name="produce" value={request.produce} onChange={updateField} maxLength={160} required placeholder="Name a crop/product or describe your question" />
            </label>

            <div className={styles.fieldRow}>
              <label className={styles.field}>Supply scale
                <select name="supplyMode" value={request.supplyMode} onChange={updateField}>
                  <option value="not-specified">To be discussed</option>
                  <option value="retail">Retail</option>
                  <option value="wholesale">Wholesale</option>
                  <option value="bulk">Bulk supply</option>
                </select>
              </label>
              <label className={styles.field}>Estimated quantity and unit
                <input name="quantity" value={request.quantity} onChange={updateField} maxLength={100} placeholder="Optional · e.g. approximate bags/kg" />
              </label>
            </div>

            <div className={styles.fieldRow}>
              <label className={styles.field}>When do you need it?
                <input name="timing" value={request.timing} onChange={updateField} maxLength={100} placeholder="Optional · approximate timing" />
              </label>
              <label className={styles.field}>Preferred town or collection area
                <input name="deliveryArea" value={request.deliveryArea} onChange={updateField} maxLength={100} placeholder="Town/area only · optional" />
              </label>
            </div>

            <label className={styles.field}>Grade, packaging or other requirements
              <textarea name="specifications" value={request.specifications} onChange={updateField} maxLength={500} rows={3} placeholder="Optional details to help the team respond" />
            </label>

            {error && <p className={styles.error} role="alert">{error}</p>}
            <button className={styles.submitButton} type="submit">Prepare WhatsApp supply enquiry <ArrowUpRight size={16} /></button>
            <p className={styles.privacyNote}>Your entries are used only to prepare a message in your browser. WhatsApp opens with a draft for you to review; nothing is sent until you press Send there. Do not include payment details or a full street address.</p>

            {draftUrl && <div className={styles.draftReady} role="status">
              <CheckCircle2 size={17} />
              <div><strong>Your enquiry draft is ready</strong><span>Review the details in WhatsApp and send them to Kedu when ready.</span><a href={draftUrl} target="_blank" rel="noreferrer">Review draft in WhatsApp <ArrowUpRight size={14} /></a></div>
            </div>}
          </form>
        </div>
      </div>
    </section>
  </>;
}
