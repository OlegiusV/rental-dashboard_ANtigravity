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
  date: string;
  deleted?: boolean;
  supplier?: { name?: string };
  lines?: FikenLine[];
}

const categoryDefinitions = [
  { id: 'utilities', title: 'Коммуналка', emoji: '⚡', note: 'Электричество, вода, септик и коммунальные сборы' },
  { id: 'internet', title: 'Интернет и связь', emoji: '🌐', note: 'Интернет, телефон и связь для бизнеса' },
  { id: 'mileage', title: 'Пробег с прицепом', emoji: '🚙', note: 'Поездки к домикам; ваш внутренний лимит — 15 поездок' },
  { id: 'tolls', title: 'Платные дороги (Bompenger)', emoji: '🛣️', note: 'Дорожные сборы по рабочим поездкам' },
  { id: 'housing-depreciation', title: 'Амортизация жилья', emoji: '🏚️', note: 'Амортизация зданий — только после отдельного расчёта' },
  { id: 'furniture-depreciation', title: 'Амортизация мебели', emoji: '🛋️', note: 'Мебель и оборудование, отражённые в Fiken' },
  { id: 'insurance', title: 'Страхование', emoji: '🛡️', note: 'Страхование домиков и имущества' },
  { id: 'building-repair', title: 'Мелкий ремонт зданий', emoji: '🔨', note: 'Материалы и небольшие работы по домикам' },
  { id: 'equipment-repair', title: 'Ремонт оборудования', emoji: '🔧', note: 'Ремонт телефона, техники и оборудования' },
  { id: 'property-tax', title: 'Налог на недвижимость', emoji: '🏛️', note: 'Eiendomsskatt по объектам' },
  { id: 'advertising', title: 'Реклама', emoji: '📱', note: 'Маркетинг, объявления и продвижение' },
  { id: 'software', title: 'Подписки и софт', emoji: '💻', note: 'Fiken, Conta, Adobe, AI и облачные сервисы' },
  { id: 'home-office', title: 'Домашний офис (Hjemmekontor)', emoji: '🏢', note: 'Расхода по банку нет; право и размер вычета требуют проверки', review: true },
  { id: 'inventory', title: 'Инвентарь до 15k', emoji: '🚜', note: 'Инструменты и недорогой инвентарь для домиков' },
  { id: 'workwear', title: 'Спецодежда с логотипом', emoji: '🦺', note: 'Рабочая одежда, отвечающая требованиям вычета', review: true },
  { id: 'education', title: 'Образование и курсы', emoji: '🎓', note: 'Профильное обучение для действующей деятельности', review: true },
  { id: 'soap', title: 'Мыло и шампуни', emoji: '🧴', note: 'Расходники для гостей' },
  { id: 'detergent', title: 'Стиральный порошок', emoji: '🫧', note: 'Средства для стирки и уборки белья' },
  { id: 'linens', title: 'Постельное бельё и полотенца', emoji: '🛏️', note: 'Текстиль для гостей' },
  { id: 'guest-gifts', title: 'Подарки гостям до 300 kr', emoji: '🎁', note: 'Небольшие гостевые наборы; лимит проверяется по каждому подарку', review: true },
  { id: 'firewood', title: 'Дрова для камина', emoji: '🪵', note: 'Дрова, используемые гостями' },
  { id: 'refreshments', title: 'Чай, кофе и специи', emoji: '☕', note: 'Продукты и приветственные наборы для гостей' },
  { id: 'nav-insurance', title: 'Мед. страховка NAV Sykepenger', emoji: '🏥', note: 'Показана запись Fiken; налоговый вычет и счёт проводки требуют проверки', review: true },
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

function categoryFor(line: FikenLine, supplier?: string): string | undefined {
  const account = line.account ?? '';
  const text = `${normalize(line.description)} ${normalize(supplier)}`;

  if (account === '7080' || /kjøring|kilometer|tilhenger/.test(text)) return 'mileage';
  if (account === '7140' || /bompenger|bompassering/.test(text)) return 'tolls';
  if (/eiendomsskatt/.test(text)) return 'property-tax';
  if (/nav/.test(text) && /forsikring|sykepenger/.test(text)) return 'nav-insurance';
  if (account === '7500' || /forsikring/.test(text)) return 'insurance';
  if (['6320', '6341'].includes(account) || /strøm|nettleie|kommunale avgifter|vann|septik/.test(text)) return 'utilities';
  if (/telenor|telefon|internett/.test(text) && !/reparasjon/.test(text)) return 'internet';
  if (/hjemmekontor|home office/.test(text)) return 'home-office';
  if (/metricool|reklame|annonser|marketing|markedsføring/.test(text)) return 'advertising';
  if (['6551', '6553', '6840', '6860', '6705'].includes(account) || /fiken|conta|adobe|anthropic|claude|chatgpt|openai|gemini|google ai|google one|skylagring|software|abonnement/.test(text)) return 'software';
  if (/avskrivning.*(bygg|bolig|hytte)|bygningsavskrivning/.test(text) || account === '6010') return 'housing-depreciation';
  if (account === '6540' || /møbler|inventar/.test(text)) return 'furniture-depreciation';
  if (/arbeidsklær|arbeidstøy|spesialklær|logo.*klær/.test(text)) return 'workwear';
  if (/kurs|utdanning|opplæring/.test(text)) return 'education';
  if (/såpe|sjampo|shampoo/.test(text) && !/dispenser/.test(text)) return 'soap';
  if (/vaskemiddel|vaskepulver|tøymykner|laundry|стиральн/.test(text)) return 'detergent';
  if (/sengetøy|håndkle|håndklær|постель|полотен/.test(text)) return 'linens';
  if (/gave|velkomstpakke|gift/.test(text)) return 'guest-gifts';
  if (/ved til|fyringsved|дров/.test(text)) return 'firewood';
  if (/kaffe|coffee|чай|\bte\b|krydder|spice/.test(text)) return 'refreshments';
  if (account === '6620' || /reparasjon.*(telefon|utstyr|maskin)|ремонт оборудования/.test(text)) return 'equipment-repair';
  if (['6600', '6690'].includes(account) || /vedlikehold.*hytte|rørdeler|fasade/.test(text)) return 'building-repair';
  if (['6500', '6560', '6590'].includes(account) || /verktøy|snego|снегоубор|utstyr|forbruksmateriell|dispenser|hagedusj/.test(text)) return 'inventory';

  return undefined;
}

function readLocalFikenConfig() {
  const directToken = process.env.FIKEN_API_TOKEN;
  const directSlug = process.env.FIKEN_COMPANY_SLUG;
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
  const slug = values.get('FIKEN_COMPANY_SLUG');
  return token && slug ? { token, slug } : null;
}

async function fetchPurchases(): Promise<FikenPurchase[]> {
  const config = readLocalFikenConfig();
  if (!config) throw new Error('Fiken configuration is unavailable');

  const allPurchases: FikenPurchase[] = [];
  for (let page = 0; page < 20; page += 1) {
    const url = new URL(`https://api.fiken.no/api/v2/companies/${config.slug}/purchases`);
    url.searchParams.set('page', String(page));
    url.searchParams.set('pageSize', '100');
    url.searchParams.set('dateGe', '2026-01-01');
    url.searchParams.set('dateLe', '2026-12-31');
    url.searchParams.set('sortBy', 'date asc');

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${config.token}`, Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Fiken returned ${response.status}`);

    const batch = (await response.json()) as FikenPurchase[];
    allPurchases.push(...batch);

    const pageCountHeader = response.headers.get('Fiken-Api-Page-Count');
    const pageCount = pageCountHeader ? Number(pageCountHeader) : 1;
    if (batch.length === 0 || page + 1 >= pageCount) break;
  }

  return allPurchases;
}

export async function getFikenExpenseSummary(): Promise<FikenExpenseSummary> {
  const categories = emptyCategories();
  const byId = new Map(categories.map((category) => [category.id, category]));

  try {
    const purchases = (await fetchPurchases()).filter((purchase) => !purchase.deleted);
    const purchaseIds = new Map<string, Set<number>>();
    let totalNet = 0;
    let totalGross = 0;
    let unclassifiedNet = 0;
    const unclassifiedPurchaseIds = new Set<number>();
    let mileageKilometers = 0;
    let trailerTrips = 0;

    for (const purchase of purchases) {
      for (const line of purchase.lines ?? []) {
        const net = (line.netPrice ?? 0) / 100;
        const gross = ((line.netPrice ?? 0) + (line.vat ?? 0)) / 100;
        totalNet += net;
        totalGross += gross;

        const categoryId = categoryFor(line, purchase.supplier?.name);
        if (!categoryId) {
          unclassifiedNet += net;
          unclassifiedPurchaseIds.add(purchase.purchaseId);
          continue;
        }

        const category = byId.get(categoryId)!;
        category.net += net;
        category.gross += gross;
        if (!purchaseIds.has(categoryId)) purchaseIds.set(categoryId, new Set());
        purchaseIds.get(categoryId)!.add(purchase.purchaseId);

        if (categoryId === 'mileage') {
          const description = normalize(line.description);
          const match = description.match(/(\d+)\s*km/);
          if (match) mileageKilometers += Number(match[1]);
          if (description.includes('tilhenger')) trailerTrips += 1;
        }
      }
    }

    for (const category of categories) {
      category.net = Math.round(category.net * 100) / 100;
      category.gross = Math.round(category.gross * 100) / 100;
      category.entries = purchaseIds.get(category.id)?.size ?? 0;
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
      unclassifiedEntries: unclassifiedPurchaseIds.size,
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
