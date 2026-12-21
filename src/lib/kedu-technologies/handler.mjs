import { validateTechnologiesSubmission } from './validation.mjs';

const MAX_BODY_BYTES = 20_000;
const SAVE_ERROR = 'Online enquiry saving is temporarily unavailable. Please call Kedu Technologies on 0115036535 and describe your request.';

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(request) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > MAX_BODY_BYTES) return { tooLarge: true };
  if (!request.body) return { invalid: true };

  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  try {
    const body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { payload: JSON.parse(new TextDecoder().decode(body)) };
  } catch {
    return { invalid: true };
  }
}

export function createTechnologiesEnquiryHandler({ saveEnquiry }) {
  if (typeof saveEnquiry !== 'function') {
    throw new TypeError('A saveEnquiry function is required.');
  }

  return async function handleTechnologiesEnquiry(request) {
    const body = await readJsonBody(request);
    if (body.tooLarge) {
      return jsonResponse({ error: 'The enquiry is too large. Shorten the details and try again.' }, 413);
    }
    if (body.invalid) {
      return jsonResponse({ error: 'The enquiry could not be read. Please review it and try again.' }, 400);
    }

    const validated = validateTechnologiesSubmission(body.payload);
    if (!validated.ok) return jsonResponse({ error: validated.error }, 400);

    try {
      const requestReference = await saveEnquiry(validated.data);
      if (typeof requestReference !== 'string' || !/^KT-[A-F0-9]{8}$/.test(requestReference)) {
        throw new Error('The persistence service returned an invalid reference.');
      }
      return jsonResponse({ requestReference }, 201);
    } catch {
      return jsonResponse({ error: SAVE_ERROR }, 503);
    }
  };
}
