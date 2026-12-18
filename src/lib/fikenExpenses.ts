import 'server-only';

import fs from 'node:fs';
import path from 'node:path';

export interface ExpenseCategorySummary {
  id: string;
  title: string;
  emoji: string;
  note: string;
  net: number;
  gross: number;
  entries: number;
  limit?: number;
  used?: number;
  unit?: string;
  secondary?: string;
  review?: boolean;
}

export interface FikenExpenseSummary {
  categories: ExpenseCategorySummary[];
  asOf: string;
  source: 'live' | 'unavailable';
  totalNet: number;
  totalGross: number;
  unclassifiedNet: number;
  unclassifiedEntries: number;
}

interface FikenLine {
  description?: string;
  account?: string;
  netPrice?: number;
  vat?: number;
}

interface FikenPurchase {
  purchaseId: number;
  transactionId?: number;
  date: string;
  deleted?: boolean;
  supplier?: { name?: string };
  lines?: FikenLine[];
}

interface FikenJournalLine {
  account?: string;
  amount?: number;
}

interface FikenJournalEntry {
  journalEntryId: number;
  transactionId?: number;
  date: string;
  deleted?: boolean;
  description?: string;
  lines?: FikenJournalLine[];
}

const categoryDefinitions = [
  { id: 'utilities', title: 'Коммуналка', emoji: '⚡', note: 'Электричество, сеть, вода, септик и коммунальные сборы (6320, 6341)' },
  { id: 'internet', title: 'Интернет и связь', emoji: '🌐', note: 'Мобильная связь и интернет для бизнеса (Telenor)' },
  { id: 'mileage', title: 'Пробег с прицепом', emoji: '🚙', note: 'Поездки к домикам (7080); внутренний лимит — 15 поездок' },
  { id: 'tolls', title: 'Платные дороги (Bompenger)', emoji: '🛣️', note: 'Дорожные сборы по рабочим поездкам (7140, Autosync)' },
  { id: 'housing-depreciation', title: 'Амортизация жилья', emoji: '🏚️', note: 'Амортизация коммерческих зданий — при применимости (6010)' },
  { id: 'furniture-depreciation', title: 'Амортизация оборудования и мебели (20 %)', emoji: '🛋️', note: 'Годовая амортизация 20 % (6015, 6017) по активам на балансе 1200/1250 (остаток 139 520 kr)' },
  { id: 'insurance', title: 'Страхование', emoji: '🛡️', note: 'Страхование домиков и имущества (7500)' },
  { id: 'building-repair', title: 'Мелкий ремонт зданий', emoji: '🔨', note: 'Материалы и обслуживание домиков (6600, 6690)' },
  { id: 'equipment-repair', title: 'Ремонт оборудования', emoji: '🔧', note: 'Ремонт телефона, техники и оснащения (6620)' },
  { id: 'property-tax', title: 'Налог на недвижимость', emoji: '🏛️', note: 'Муниципальный eiendomsskatt по объектам (7750)' },
  { id: 'advertising', title: 'Реклама', emoji: '📱', note: 'Маркетинг, продвижение и аналитика соцсетей' },
  { id: 'software', title: 'Подписки, софт и учёт', emoji: '💻', note: 'Fiken, Conta, Adobe, ChatGPT, Gemini, ElevenLabs, HeyGen (6551, 6553, 6705)' },
  { id: 'home-office', title: 'Кладовая / склад и офис', emoji: '🏢', note: 'Доля аренды отдельной кладовой под инвентарь домиков (6300, Skatte-ABC B-14.5)' },
  { id: 'inventory', title: 'Инвентарь и мебель до 15k', emoji: '🚜', note: 'Инструменты, оснащение и расходные материалы до 15 000 kr (6500, 6540, 6560, 6590)' },
  { id: 'workwear', title: 'Спецодежда с логотипом', emoji: '🦺', note: 'Рабочая одежда, отвечающая требованиям вычета', review: true },
  { id: 'education', title: 'Образование и курсы', emoji: '🎓', note: 'Профильное обучение для действующей деятельности', review: true },
  { id: 'soap', title: 'Мыло и шампуни', emoji: '🧴', note: 'Гигиенические расходники для гостей' },
  { id: 'detergent', title: 'Стиральный порошок', emoji: '🫧', note: 'Средства для стирки и уборки' },
  { id: 'linens', title: 'Постельное бельё и полотенца', emoji: '🛏️', note: 'Текстиль для гостей' },
  { id: 'guest-gifts', title: 'Подарки гостям до 300 kr', emoji: '🎁', note: 'Небольшие приветственные наборы для гостей' },
  { id: 'firewood', title: 'Дрова для камина', emoji: '🪵', note: 'Дрова, используемые гостями' },
  { id: 'refreshments', title: 'Чай, кофе и специи', emoji: '☕', note: 'Чай, кофе и базовые продукты для гостей' },
  { id: 'platform-bank-fees', title: 'Комиссии платформ и банка', emoji: '💳', note: 'Комиссии Booking/Airbnb/Campanyon (7210), эквайринг и Folio (7770), пошлины и оценка (6795, 7798)' },
  { id: 'nav-insurance', title: 'Мед. страховка NAV Sykepenger', emoji: '🏥', note: 'Оплачено лично 20 181 kr (24.08.2026) — заявляется отдельным вычетом в Skattemelding' },
] as const;

function emptyCategories(): ExpenseCategorySummary[] {
  return categoryDefinitions.map((category) => ({
    ...category,
    net: 0,
    gross: 0,
    entries: 0,
    ...(category.id === 'mileage' ? { limit: 15, used: 0, unit: 'поездок' } : {}),
  }));
}

function normalize(value?: string) {
  return (value ?? '').toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ').trim();
}

function categoryFor(account: string, rawText: string): string | undefined {
  const text = normalize(rawText);

  if (account === '7080' || /kjøring|kilometer|tilhenger/.test(text)) return 'mileage';
  if (account === '7140' || /bompenger|bompassering|autosync/.test(text)) return 'tolls';
  if (account === '7750' || /eiendomsskatt/.test(text)) return 'property-tax';
  if (/nav/.test(text) && /forsikring|sykepenger/.test(text)) return 'nav-insurance';
  if (account === '7500') return 'insurance';
  if (['6320', '6341'].includes(account)) return 'utilities';
  if (account === '6300' || /hjemmekontor|home office|kjellerbod|lagerrom/.test(text)) return 'home-office';
  if (account === '6010') return 'housing-depreciation';
  if (['6015', '6017'].includes(account)) return 'furniture-depreciation';
  if (/telenor|telefon|internett|starlink/.test(text) && !/reparasjon/.test(text)) return 'internet';
  if (/metricool|reklame|annonser|marketing|markedsføring/.test(text)) return 'advertising';
  if (['6551', '6553', '6840', '6860', '6705'].includes(account) || /fiken|conta|adobe|anthropic|claude|chatgpt|openai|gemini|google ai|google one|elevenlabs|heygen|skylagring|software|abonnement/.test(text)) return 'software';
  if (account === '6620') return 'equipment-repair';
  if (['6600', '6690'].includes(account)) return 'building-repair';
  if (['7210', '7770', '7798', '6795', '7740'].includes(account)) return 'platform-bank-fees';
  if (/arbeidsklær|arbeidstøy|spesialklær|logo.*klær/.test(text)) return 'workwear';
  if (/kurs|utdanning|opplæring/.test(text)) return 'education';
  if (/såpe|sjampo|shampoo/.test(text) && !/dispenser/.test(text)) return 'soap';
  if (/vaskemiddel|vaskepulver|tøymykner|laundry|стиральн/.test(text)) return 'detergent';
  if (/sengetøy|håndkle|håndklær|постель|полотен/.test(text)) return 'linens';
  if (/gave|velkomstpakke|gift/.test(text)) return 'guest-gifts';
  if (/ved til|fyringsved|дров/.test(text)) return 'firewood';
  if (/kaffe|coffee|чай|\bte\b|krydder|spice/.test(text)) return 'refreshments';
  if (['6500', '6540', '6560', '6590'].includes(account)) return 'inventory';

  return undefined;
}

function readLocalFikenConfig() {
  const directToken = process.env.FIKEN_API_TOKEN;
  const directSlug = process.env.FIKEN_COMPANY_SLUG || 'matushevskyi-cabins';
  if (directToken && directSlug) return { token: directToken, slug: directSlug };

  const candidates = [
    path.resolve(process.cwd(), '../../../Документы/Fiken-Folio-API/.env'),
    path.resolve(process.cwd(), '../../../../Документы/Fiken-Folio-API/.env'),
    'C:/Users/olevg/Desktop/Документы/Fiken-Folio-API/.env',
  ];
  const envPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!envPath) return null;

  const values = new Map<string, string>();
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
    values.set(key, value);
  }
  const token = values.get('FIKEN_API_TOKEN');
  const slug = values.get('FIKEN_COMPANY_SLUG') || 'matushevskyi-cabins';
  return token && slug ? { token, slug } : null;
}

async function fetchPaginated<T>(slug: string, token: string, endpoint: string): Promise<T[]> {
  const allItems: T[] = [];
  for (let page = 0; page < 25; page += 1) {
    const url = new URL(`https://api.fiken.no/api/v2/companies/${slug}/${endpoint}`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('dateGe', '2026-01-01');
    url.searchParams.set('dateLe', '2026-12-31');

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Fiken returned ${response.status}`);

    const batch = (await response.json()) as T[];
    allItems.push(...batch);

    const pageCountHeader = response.headers.get('Fiken-Api-Page-Count');
    const pageCount = pageCountHeader ? Number(pageCountHeader) : 1;
    if (batch.length === 0 || page + 1 >= pageCount) break;
  }

  return allItems;
}

export async function getFikenExpenseSummary(): Promise<FikenExpenseSummary> {
  const categories = emptyCategories();
  const byId = new Map(categories.map((category) => [category.id, category]));

  try {
    const config = readLocalFikenConfig();
    if (!config) throw new Error('Fiken configuration is unavailable');

    const [journalRaw, purchasesRaw] = await Promise.all([
      fetchPaginated<FikenJournalEntry>(config.slug, config.token, 'journalEntries'),
      fetchPaginated<FikenPurchase>(config.slug, config.token, 'purchases'),
    ]);

    const purchaseByTx = new Map<number, FikenPurchase>();
    for (const p of purchasesRaw) {
      if (!p.deleted && p.transactionId) {
        purchaseByTx.set(p.transactionId, p);
      }
    }

    const activeJournal = journalRaw.filter((je) => {
      const desc = je.description ?? '';
      return !je.deleted && !desc.startsWith('Motlinje for:') && !desc.startsWith('Annullering av ');
    });

    const entryIds = new Map<string, Set<number>>();
    let totalNet = 0;
    let totalGross = 0;
    let unclassifiedNet = 0;
    const unclassifiedIds = new Set<number>();
    let mileageKilometers = 0;
    let trailerTrips = 0;

    for (const je of activeJournal) {
      const matchedPurchase = je.transactionId ? purchaseByTx.get(je.transactionId) : undefined;
      const unusedPurchaseLines = [...(matchedPurchase?.lines ?? [])];
      const supplierName = matchedPurchase?.supplier?.name ?? '';

      const lines = je.lines ?? [];
      const entryInputVat = lines
        .filter((l) => /^271[134]/.test(l.account ?? ''))
        .reduce((s, l) => s + Math.max(0, (l.amount ?? 0) / 100), 0);
      const entryExpenseTotal = lines
        .filter((l) => {
          const c = Number((l.account ?? '').split(':')[0]);
          return Number.isInteger(c) && c >= 4000 && c <= 8999;
        })
        .reduce((s, l) => s + (l.amount ?? 0) / 100, 0);

      for (const line of lines) {
        const account = (line.account ?? '').split(':')[0];
        const codeNum = Number(account);
        if (!Number.isInteger(codeNum) || codeNum < 4000 || codeNum > 8999) continue;

        const net = (line.amount ?? 0) / 100;
        let lineVat = 0;
        let lineDescription = je.description ?? '';

        const matchIdx = unusedPurchaseLines.findIndex(
          (pl) => pl.account === account && pl.netPrice === line.amount,
        );
        if (matchIdx !== -1) {
          const [pl] = unusedPurchaseLines.splice(matchIdx, 1);
          lineDescription = `${pl.description ?? ''} ${supplierName} ${je.description ?? ''}`;
          lineVat = (pl.vat ?? 0) / 100;
        } else if (matchedPurchase) {
          const allDesc = (matchedPurchase.lines ?? []).map((pl) => pl.description ?? '').join(' ');
          lineDescription = `${allDesc} ${supplierName} ${je.description ?? ''}`;
          if (entryExpenseTotal > 0 && entryInputVat > 0) {
            lineVat = entryInputVat * (net / entryExpenseTotal);
          }
        } else if (entryExpenseTotal > 0 && entryInputVat > 0) {
          lineVat = entryInputVat * (net / entryExpenseTotal);
        }

        const gross = net + lineVat;
        totalNet += net;
        totalGross += gross;

        const categoryId = categoryFor(account, lineDescription);
        if (!categoryId) {
          unclassifiedNet += net;
          unclassifiedIds.add(je.journalEntryId);
          continue;
        }

        const category = byId.get(categoryId)!;
        category.net += net;
        category.gross += gross;
        if (!entryIds.has(categoryId)) entryIds.set(categoryId, new Set());
        entryIds.get(categoryId)!.add(je.journalEntryId);

        if (categoryId === 'mileage') {
          const description = normalize(lineDescription);
          const match = description.match(/(\d+)\s*km/);
          if (match) mileageKilometers += Number(match[1]);
          if (description.includes('tilhenger')) trailerTrips += 1;
        }
      }
    }

    for (const category of categories) {
      category.net = Math.round(category.net * 100) / 100;
      category.gross = Math.round(category.gross * 100) / 100;
      category.entries = entryIds.get(category.id)?.size ?? 0;
      if (category.id === 'mileage') {
        category.used = category.entries;
        category.secondary = `${mileageKilometers.toLocaleString('ru-RU')} км · с прицепом отмечено ${trailerTrips}`;
      }
    }

    return {
      categories,
      asOf: new Date().toISOString().slice(0, 10),
      source: 'live',
      totalNet: Math.round(totalNet * 100) / 100,
      totalGross: Math.round(totalGross * 100) / 100,
      unclassifiedNet: Math.round(unclassifiedNet * 100) / 100,
      unclassifiedEntries: unclassifiedIds.size,
    };
  } catch {
    return {
      categories,
      asOf: new Date().toISOString().slice(0, 10),
      source: 'unavailable',
      totalNet: 0,
      totalGross: 0,
      unclassifiedNet: 0,
      unclassifiedEntries: 0,
    };
  }
}
