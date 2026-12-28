import { apiFetch } from '@shared/api/api';
import type { CopilotThreadPayload } from './types';

export function fetchCopilotSession(): Promise<CopilotThreadPayload> {
  return apiFetch<CopilotThreadPayload>('/copilot/session');
}

export function sendCopilotMessage(payload: {
  text?: string;
  action_id?: string;
  action_label?: string;
  current_page: string;
}): Promise<{ thread: CopilotThreadPayload }> {
  return apiFetch<{ thread: CopilotThreadPayload }>('/copilot/message', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function sendCopilotAudio(blob: Blob): Promise<{ thread: CopilotThreadPayload }> {
  const form = new FormData();
  const ext = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'm4a' : 'webm';
  form.append('audio', blob, `voice-note.${ext}`);
  return apiFetch<{ thread: CopilotThreadPayload }>('/copilot/message', {
    method: 'POST',
    body: form,
  });
}

export function sendCopilotDocument(
  file: File,
  currentPage: string,
  prompt?: string,
): Promise<{ thread: CopilotThreadPayload }> {
  const fd = new FormData();
  fd.append('document', file);
  if (prompt) fd.append('prompt', prompt);
  fd.append('current_page', currentPage);
  return apiFetch<{ thread: CopilotThreadPayload }>('/copilot/message', {
    method: 'POST',
    body: fd,
  });
}

export function resetCopilotSession(): Promise<CopilotThreadPayload> {
  return apiFetch<CopilotThreadPayload>('/copilot/session', { method: 'DELETE' });
}
