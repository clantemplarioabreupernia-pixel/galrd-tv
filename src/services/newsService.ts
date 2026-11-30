import { TickerItem } from '../types';

export const fetchLiveNewsApi = async (): Promise<TickerItem[]> => {
  const apiKey = (import.meta as any).env?.VITE_NEWS_API_KEY || 'c32950f1905249019a8656ed629b60a0';
  const newItems: TickerItem[] = [];

  // Attempt 1: NewsAPI call for Culture, Music & Tech (English)
  try {
    const res = await fetch(
      `https://newsapi.org/v2/top-headlines?category=entertainment&language=en&pageSize=8&apiKey=${apiKey}`
    );
    const data = await res.json();

    if (data.status === 'ok' && Array.isArray(data.articles) && data.articles.length > 0) {
      data.articles.forEach((art: any, idx: number) => {
        if (art.title) {
          const sourceName = art.source?.name ? `${art.source.name.toUpperCase()}: ` : '';
          const uniqueId = `galdrnews-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
          newItems.push({
            id: uniqueId,
            text: `CULTURA POP & MÚSICA // ${sourceName}${art.title.trim().toUpperCase()}`,
            category: 'NOTICIA',
            active: true,
          });
        }
      });
      if (newItems.length > 0) return newItems;
    }
  } catch (e) {
    console.warn('NewsAPI fallback to GALDR TV editorial ticker:', e);
  }

  // Fallback high-impact Nordic Rock, Old English & Procedural Broadcast tickers
  return [
    {
      id: 'galdr-fb-1',
      text: 'ᚱ GALDR TV NORDIC // PANTALLA LÍQUIDA 10D ACTIVA A 60 FPS · 18,000 BIOPIXTELES EN MORFOGÉNESIS DETERMINISTA',
      category: 'NOTICIA',
      active: true,
    },
    {
      id: 'galdr-fb-2',
      text: '🎵 SKALD RECORDS P₃₃ // TECLADO DE 33 RUNAS FUTHORC (29 CICADA 3301 + ᛢ ᛣ ᛤ ᚸ) AFINADO A 261.6256 HZ EN VIVO',
      category: 'NOTICIA',
      active: true,
    },
    {
      id: 'galdr-fb-3',
      text: '⚔️ OLD ENGLISH (ÆNGLISC) // CICLO DE LECTURA DE BEOWULF, EDDA POÉTICA Y CRÓNICAS NÓRDICAS CON LIP-SYNC FORMÁNTE',
      category: 'NOTICIA',
      active: true,
    },
    {
      id: 'galdr-fb-4',
      text: '🎸 ROCK NÓRDICO & TAGELHARPA // SESIONES EN INGLÉS PARA AUDIENCIA ANGLOPARLANTE CON SATURACIÓN ARMÓNICA TANH',
      category: 'NOTICIA',
      active: true,
    },
    {
      id: 'galdr-fb-5',
      text: '📢 PAUTA COMERCIAL GALDR TV // SPOTS DE 30s, VITRINA FUTHARK Y PATROCINIO EN SHOW DISPONIBLES 24/7',
      category: 'COMUNICADO',
      active: true,
    },
  ];
};
