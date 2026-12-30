import type { APIRoute } from "astro";
import { guardApiRequest } from "../../../lib/api/requestGuard";
import { createSubmissionRecord } from "../../../lib/domain/submissions";
import { jsonError, jsonResponse } from "../../../lib/http";
import { validateSubmissionInput, type SubmissionInput } from "../../../lib/submissions";
import { getSubmissionsKv, saveSubmissionRecord } from "../../../lib/storage/submissions";

export const prerender = false;

export const POST: APIRoute = async ({ request, locals }) => {
  const kv = getSubmissionsKv(locals.env ?? {});
  if (!kv) {
    return jsonError("Ledger storage is not configured.", 500);
  }

  const guarded = await guardApiRequest<unknown, SubmissionInput>(request, locals, kv, {
    auth: {
      mode: "resident",
      buildingScopeFrom: (payload) => payload?.building ?? null,
    },
    parseBody: {
      fallback: null as unknown,
    },
    validate: (payload) => {
      const validation = validateSubmissionInput(payload);
      if (!validation.ok) {
        return {
          ok: false,
          message: "We couldn't save this to the building's record.",
          details: { details: [...validation.errors] },
        };
      }
      return { ok: true, data: validation.data };
    },
    rateLimit: () => ({
      kv,
      keyPrefix: "rate:submission",
      limit: 6,
      windowMs: 60_000,
      message: "Too many submissions. Try again soon.",
    }),
    audit: {
      kv,
      action: "submission.create",
      scope: "resident",
      logRejected: true,
    },
  });

  if (!guarded.ok) {
    return guarded.response;
  }

  const validatedPayload = guarded.context.payload;
  if (!validatedPayload) {
    return jsonError("We couldn't save this to the building's record.", 400);
  }

  const warningValidation = validateSubmissionInput(validatedPayload);
  const warnings = warningValidation.ok ? warningValidation.warnings : [];

  const record = createSubmissionRecord(validatedPayload);
  await saveSubmissionRecord(kv, record);
  await guarded.context.logAuditSuccess(record.id);

  return jsonResponse(
    {
      id: record.id,
      url: `/submissions/${record.id}`,
      warnings,
    },
    201
  );
};
