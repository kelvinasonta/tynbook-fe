export interface PublicAnnouncement {
  id: number;
  title: string;
  body: string;
  audience?: string | null;
  severity?: string | null;
  published_at?: string | null;
  expires_at?: string | null;
}

export interface AnnouncementDesign {
  bg?: string;
  text?: string;
  accent?: string;
  icon?: 'star' | 'sparkles' | 'megaphone' | 'gift' | 'info' | 'alert';
  garland?: boolean;
  ctaLabel?: string;
  ctaUrl?: string;
}

const DESIGN_REGEX = /\n?<!--tynbook:(\{[\s\S]*?\})-->\s*$/;

export function parseAnnouncementBody(rawBody: string): {
  text: string;
  design: AnnouncementDesign | null;
} {
  const match = rawBody.match(DESIGN_REGEX);
  if (!match) {
    return { text: rawBody, design: null };
  }
  const text = rawBody.replace(DESIGN_REGEX, '').trimEnd();
  try {
    const design = JSON.parse(match[1]) as AnnouncementDesign;
    return { text, design };
  } catch {
    return { text, design: null };
  }
}
