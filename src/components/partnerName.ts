import type { TFunction } from 'i18next';

import { usePartner } from '../state/partner';

/** The partner's display name from the last sync, or null when unknown. */
export function usePartnerName(): string | null {
  return usePartner((s) => s.partnerName);
}

/** `<key>Named` with the partner's name when it is known; otherwise `<key>` ("your partner"). */
export function withPartnerName(t: TFunction, key: string, name: string | null | undefined): string {
  return name ? t(`${key}Named`, { name }) : t(key);
}
