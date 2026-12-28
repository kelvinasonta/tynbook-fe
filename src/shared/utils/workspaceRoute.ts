const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isWorkspaceUuid(value?: string | null): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}

export function orgPath(orgUuid: string | undefined | null, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!orgUuid) {
    return normalized;
  }
  const stripped = stripOrgPrefix(normalized);
  return stripped === '/' || stripped === '/dashboard'
    ? `/org/${orgUuid}`
    : `/org/${orgUuid}${stripped}`;
}

export function stripOrgPrefix(pathname: string): string {
  const match = pathname.match(
    /^(?:\/org)?\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(\/.*)?$/i
  );
  if (!match) {
    return pathname || '/';
  }
  return match[2] || '/';
}
