import { apiFetch } from '@shared/api/api';

export type ContactTopicKey = 'general' | 'sales' | 'support' | 'partnership' | 'billing';

export interface ContactSubmissionPayload {
  name: string;
  email: string;
  company_name?: string;
  phone?: string;
  topic: ContactTopicKey;
  subject: string;
  message: string;
  website?: string;
}

export interface ContactSubmissionResponse {
  reference: string;
  message: string;
}

export function submitContactMessage(
  payload: ContactSubmissionPayload,
): Promise<ContactSubmissionResponse> {
  return apiFetch<ContactSubmissionResponse>('/public/contact', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
