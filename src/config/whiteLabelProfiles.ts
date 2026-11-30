import { StationOwnerProfile } from '../types';
import { GALDR_TV_OWNER_PROFILE } from './stationOwnerConfig';

export const WHITE_LABEL_TV_CONFIGS: Record<'tv1_nordic' | 'tv2_noticias' | 'tv3_entretenimiento', StationOwnerProfile> = {
  tv1_nordic: GALDR_TV_OWNER_PROFILE,
  tv2_noticias: {
    ...GALDR_TV_OWNER_PROFILE,
    tenantId: 'tenant-02-noticias-24h',
    stationName: 'CRISTAL NOTICIAS 24H',
    shortName: 'NOTICIAS · P33 LIVE',
    tagline: 'Información en Vivo y Participación Ciudadana 24/7',
    accentHex: '#00f0ff',
    defaultLowerThird: { ...GALDR_TV_OWNER_PROFILE.defaultLowerThird, title: 'CRISTAL NOTICIAS 24H · EN VIVO', theme: 'omega' },
  },
  tv3_entretenimiento: {
    ...GALDR_TV_OWNER_PROFILE,
    tenantId: 'tenant-03-show-interactivo',
    stationName: 'OMEGA SHOW TV',
    shortName: 'OMEGA SHOW · LIVE',
    tagline: 'Entretenimiento Interactivo y Música en Tiempo Real',
    accentHex: '#ec4899',
    defaultLowerThird: { ...GALDR_TV_OWNER_PROFILE.defaultLowerThird, title: 'OMEGA SHOW TV · ELENCO EN VIVO', theme: 'classic' },
  },
};
