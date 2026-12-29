// 辞書の単語ページで「イギリス英語」のラベルを出す意味（dictionary_cache の senseId）。
// phrase_cards で locale が en-GB の1語の見出しのうち、/word/<語> で熟語ページではなく辞書の単語ページが開くものが対象。
// row（列・口論）や lift（持ち上げる・エレベーター）のように英米共通の意味も並ぶので、語ではなく意味ごとに付ける。
// grand・revision・well は、phrase_cards と同じ意味が辞書に無いので入れていない
const BRITISH_SENSES: Record<string, string[]> = {
  appraisal: ['m_en_gbus0042300.008'],
  banter: ['m_en_gbus0072100.005', 'm_en_gbus0072100.008'],
  bin: ['m_en_gbus0094810.006', 'm_en_gbus0094810.022', 'm_en_gbus0094810.028'],
  blimey: ['m_en_gbus0103500.007'],
  boot: ['m_en_gbus0114300.017'],
  brew: ['m_en_gbus0124700.014', 'm_en_gbus0124700.024'],
  brilliant: ['m_en_gbus0125950.013'],
  cheers: ['m_en_gbus0172490.011', 'm_en_gbus0172490.012'],
  codswallop: ['m_en_gbus0196650.007', 'codswallop__noun__ai_1'],
  cupboard: ['m_en_gbus0241450.005'],
  cuppa: ['cuppa__noun__ai_1', 'm_en_gbus0241620.005', 'm_en_gbus0241620.009'],
  dead: ['m_en_gbus0253630.034'],
  dodgy: ['m_en_gbus0287660.007', 'm_en_gbus0287660.011', 'm_en_gbus0287660.012'],
  draughty: ['m_en_gbus0296930.009', 'm_en_gbus0296930.020'],
  git: ['git__noun__ai_1', 'm_en_gbus0415130.005'],
  gormless: ['gormless__adjective__ai_1', 'm_en_gbus0424510.003'],
  jumper: ['m_en_gbus0537710.006'],
  kip: ['m_en_gbus0550570.006', 'm_en_gbus0550570.020'],
  knackered: ['knackered__adjective__ai_1', 'm_en_gbus1193148.004', 'm_en_gbus1193148.005'],
  lift: ['m_en_gbus0581040.039'],
  mate: ['m_en_gbus0623490.015', 'm_en_gbus0623490.018'],
  mental: ['m_en_gbus0632860.011', 'm_en_gbus0632860.059'],
  pint: ['m_en_gbus0783010.010'],
  plaster: ['m_en_gbus0787920.013'],
  queue: ['m_en_gbus0837500.006', 'm_en_gbus0837500.018'],
  quieten: ['m_en_gbus0837900.005'],
  reckon: ['m_en_gbus0851130.014'],
  row: ['m_en_gbus0885150.006', 'm_en_gbus0885150.020'],
  rumble: ['m_en_gbus0888150.017'],
  sack: ['m_en_gbus0891480.016', 'm_en_gbus0891480.026'],
  scarper: ['scarper__verb__ai_1', 'm_en_gbus0905440.005'],
  shirty: ['shirty__adjective__ai_1', 'm_en_gbus0936850.007'],
  'talking point': ['m_en_gbus1028330.004'],
  term: ['m_en_gbus1040890.030'],
  turnover: ['m_en_gbus1083480.006'],
}

const BRITISH_SENSE_IDS = new Set(Object.values(BRITISH_SENSES).flat())

export function isBritishSense(senseId: string): boolean {
  return BRITISH_SENSE_IDS.has(senseId)
}
