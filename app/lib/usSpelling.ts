/**
 * usSpelling.ts
 * 英米で綴りが違う見出し語の対応表。
 *
 * 辞書データ（words / dictionary_cache）の見出しはイギリス綴りなので、
 * 表示のときに UK → US、検索のときに US → UK へ読み替える。
 */

const UK_TO_US: Record<string, string> = {
  // 辞書データには chaperon / flier とあるが、今のアメリカ英語では同じ綴りがふつう
  chaperone: 'chaperone',
  flyer: 'flyer',
  catalogue: 'catalog',
  acknowledgement: 'acknowledgment',
  ageing: 'aging',
  anaemic: 'anemic',
  anaesthesia: 'anesthesia',
  anaesthetic: 'anesthetic',
  anaesthetist: 'anesthetist',
  anaesthetize: 'anesthetize',
  analyse: 'analyze',
  appal: 'appall',
  artefact: 'artifact',
  behaviour: 'behavior',
  behaviourism: 'behaviorism',
  caesarean: 'cesarean',
  calibre: 'caliber',
  candour: 'candor',
  catalyse: 'catalyze',
  centrepiece: 'centerpiece',
  clamour: 'clamor',
  cosy: 'cozy',
  councillor: 'councilor',
  counselling: 'counseling',
  counsellor: 'counselor',
  demeanour: 'demeanor',
  diarrhoea: 'diarrhea',
  disfavour: 'disfavor',
  dishevelled: 'disheveled',
  distil: 'distill',
  draught: 'draft',
  draughtboard: 'draftboard',
  draughtsman: 'draftsman',
  draughtsmanship: 'draftsmanship',
  draughtswoman: 'draftswoman',
  draughty: 'drafty',
  endeavour: 'endeavor',
  enrol: 'enroll',
  enrolment: 'enrollment',
  epicentre: 'epicenter',
  favour: 'favor',
  favourable: 'favorable',
  favourably: 'favorably',
  favoured: 'favored',
  favourite: 'favorite',
  favouritism: 'favoritism',
  fervour: 'fervor',
  fibre: 'fiber',
  fulfil: 'fulfill',
  goitre: 'goiter',
  gonorrhoea: 'gonorrhea',
  gruelling: 'grueling',
  haemorrhage: 'hemorrhage',
  haemorrhoids: 'hemorrhoids',
  honour: 'honor',
  instalment: 'installment',
  instil: 'instill',
  labour: 'labor',
  lacklustre: 'lackluster',
  leukaemia: 'leukemia',
  manoeuvre: 'maneuver',
  meagre: 'meager',
  misdemeanour: 'misdemeanor',
  modelling: 'modeling',
  mollusc: 'mollusk',
  mould: 'mold',
  moult: 'molt',
  neighbourhood: 'neighborhood',
  neighbouring: 'neighboring',
  'non-profit': 'nonprofit',
  odour: 'odor',
  oesophagus: 'esophagus',
  paediatrician: 'pediatrician',
  palaeontology: 'paleontology',
  paralyse: 'paralyze',
  parlour: 'parlor',
  pharmacopoeia: 'pharmacopeia',
  plough: 'plow',
  practise: 'practice',
  practised: 'practiced',
  practising: 'practicing',
  pretence: 'pretense',
  programme: 'program',
  pyjamas: 'pajamas',
  rancour: 'rancor',
  revelling: 'reveling',
  'run-off': 'runoff',
  savannah: 'savanna',
  saviour: 'savior',
  savour: 'savor',
  sceptical: 'skeptical',
  sizeable: 'sizable',
  sombre: 'somber',
  spectre: 'specter',
  sulphur: 'sulfur',
  theatre: 'theater',
  toxaemia: 'toxemia',
  tranquillizers: 'tranquilizers',
  tumour: 'tumor',
  unequalled: 'unequaled',
  unfavourable: 'unfavorable',
  unfavourably: 'unfavorably',
  uraemia: 'uremia',
  vapour: 'vapor',
}

// アメリカ綴りの側も独立した見出し語なので、検索でイギリス綴りへ読み替えないもの
// （draft = 下書き、mold = かび、practice = 名詞、program = コンピューターのプログラム など）
const US_WORDS_WITH_OWN_ENTRY = new Set([
  'draft', 'draftsman', 'draftsmanship', 'mold', 'practice', 'program',])

const US_TO_UK = new Map(
  Object.entries(UK_TO_US)
    .filter(([uk, us]) => uk !== us && !US_WORDS_WITH_OWN_ENTRY.has(us))
    .map(([uk, us]) => [us, uk]),
)

export function toUsSpelling(headword: string): string | undefined {
  return Object.hasOwn(UK_TO_US, headword) ? UK_TO_US[headword] : undefined
}

/** 検索語がアメリカ綴りなら、辞書の見出し（イギリス綴り）に直す */
export function toDictionarySpelling(query: string): string {
  return US_TO_UK.get(query.trim().toLowerCase()) ?? query
}
