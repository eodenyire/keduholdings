import express from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';

const CALLBACK_BODY_LIMIT = '32kb';

function constantTimeTokenMatch(supplied, expected) {
  if (typeof supplied !== 'string' || typeof expected !== 'string' || !supplied || !expected) return false;
  const suppliedDigest = createHash('sha256').update(supplied, 'utf8').digest();
  const expectedDigest = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(suppliedDigest, expectedDigest);
}

function firstMetadataValue(items, name) {
  if (!Array.isArray(items)) return undefined;
  return items.find((item) => item && item.Name === name)?.Value;
}

/**
 * Create a small Express router for Safaricom's server-to-server STK callback.
 *
 * `persistProviderEvent` must atomically store `event` using its `eventKey` as a
 * unique idempotency key. Treat a duplicate-key conflict as an already-stored
 * event. Do not confirm a payment or activate network access in this callback;
 * a trusted worker must independently verify the transaction with Daraja first.
 *
 * Mount with: app.use('/api/mpesa', createDarajaStkCallbackRouter({ persistProviderEvent }))
 * Callback URL: https://<host>/api/mpesa/callback?token=<DARAJA_CALLBACK_TOKEN>
 *
 * Protect the route with HTTPS. Redact this callback URL's query string in all
 * proxy/application access logs; never log req.originalUrl, request headers, or
 * the raw callback body. This endpoint is not a Supabase Auth browser route.
 */
export function createDarajaStkCallbackRouter({ persistProviderEvent }) {
  if (typeof persistProviderEvent !== 'function') {
    throw new TypeError('persistProviderEvent must be an async idempotent event writer.');
  }

  const router = express.Router();

  router.post('/callback', express.json({ limit: CALLBACK_BODY_LIMIT, strict: true }), async (req, res) => {
    const expectedToken = process.env.DARAJA_CALLBACK_TOKEN;
    const suppliedToken = typeof req.query.token === 'string' ? req.query.token : '';
    if (!constantTimeTokenMatch(suppliedToken, expectedToken)) {
      return res.status(401).json({ ResultCode: 1, ResultDesc: 'Not authorized' });
    }

    const callback = req.body?.Body?.stkCallback;
    const checkoutRequestId = typeof callback?.CheckoutRequestID === 'string'
      ? callback.CheckoutRequestID.trim()
      : '';
    const merchantRequestId = typeof callback?.MerchantRequestID === 'string'
      ? callback.MerchantRequestID.trim()
      : '';
    const resultCode = callback?.ResultCode;
    if (
      !checkoutRequestId || checkoutRequestId.length > 120 ||
      !merchantRequestId || merchantRequestId.length > 120 ||
      !Number.isSafeInteger(resultCode)
    ) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid transaction callback' });
    }

    const metadata = callback?.CallbackMetadata?.Item;
    const amountValue = firstMetadataValue(metadata, 'Amount');
    const amount = amountValue == null ? null : Number(amountValue);
    const receiptValue = firstMetadataValue(metadata, 'MpesaReceiptNumber');
    const phoneValue = firstMetadataValue(metadata, 'PhoneNumber');
    const receipt = typeof receiptValue === 'string' ? receiptValue.trim().slice(0, 40) : null;
    const phoneDigits = typeof phoneValue === 'string' ? phoneValue.replace(/\D/g, '').slice(0, 15) : null;
    const safeAmount = Number.isFinite(amount) && amount >= 0 && amount <= 1_000_000
      ? amount
      : null;
    const resultDescription = typeof callback.ResultDesc === 'string'
      ? callback.ResultDesc.trim().slice(0, 180)
      : '';
    const eventKey = createHash('sha256')
      .update(['safaricom_daraja', checkoutRequestId, resultCode, receipt || ''].join('|'))
      .digest('hex');

    const event = {
      provider: 'safaricom_daraja',
      eventKey,
      eventType: 'mpesa.stk.callback',
      checkoutRequestId,
      merchantRequestId,
      resultCode,
      resultDescription,
      metadata: {
        amountKes: safeAmount,
        receipt,
        phoneDigits,
      },
    };

    try {
      await persistProviderEvent(event);
    } catch {
      // Return non-2xx so Safaricom can retry; do not expose DB details.
      return res.status(503).json({ ResultCode: 1, ResultDesc: 'Callback could not be stored; retry later' });
    }

    return res.status(200).json({ ResultCode: 0, ResultDesc: 'Callback accepted for verification' });
  });

  return router;
}
