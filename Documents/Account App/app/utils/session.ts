type SessionPayload = {
  user?: { id: string; email: string | null };
  company?: { id: string; name: string } | null;
  data?: SessionPayload;
};

export function unwrapSession(payload: SessionPayload | null | undefined) {
  if (!payload) return null;
  if (payload.user || payload.company !== undefined) return payload;
  if (payload.data) return unwrapSession(payload.data);
  return payload;
}
