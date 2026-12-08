// All on-screen Telugu. MACHINE DRAFT: needs native-speaker review before anyone outside the team sees it.
// English glosses are for the hackathon judges only (decision: Telugu-only product).
// Didi's spoken lines live in voice-lines.json (one source for the caption and the recorded clip).
import { CalendarClock, FileText, ShieldCheck, Siren, type LucideIcon } from 'lucide-react';
import LINES from './voice-lines.json';
import type { Clip } from './didi/voice';

export const V = LINES;

export type FnId = 'policies' | 'covered' | 'dates' | 'sos';
export const FUNCTIONS: { id: FnId; te: string; en: string; icon: LucideIcon; clip: Clip; page: Clip }[] = [
  { id: 'policies', te: 'నా బీమాలు', en: 'My policies', icon: FileText, clip: 'fn_policies', page: 'page_policies' },
  { id: 'covered', te: 'ఏమి కవర్ అవుతుంది', en: "What's covered", icon: ShieldCheck, clip: 'fn_covered', page: 'page_covered' },
  { id: 'dates', te: 'ముఖ్యమైన తేదీలు', en: 'Important dates', icon: CalendarClock, clip: 'fn_dates', page: 'page_dates' },
  { id: 'sos', te: 'ఏదో జరిగింది', en: 'Something happened', icon: Siren, clip: 'fn_sos', page: 'page_sos' },
];
export const fn = (id: FnId) => FUNCTIONS.find(f => f.id === id)!;

export const T = {
  app: 'సురక్ష సాథి',
  trust: 'ప్రశాంతి బాలమందిర ట్రస్ట్',
  sample: 'నమూనా కుటుంబం',
  sampleEn: 'Sample family, not real data',
  meet: 'దీదీని కలవండి',
  didi: 'దీదీ',
  tapDidi: 'దీదీతో మాట్లాడండి',
  didiLoading: 'దీదీ వస్తున్నారు…',
  didiError: 'దీదీ బొమ్మ రాలేదు. ఆమె మాట మాత్రం వినిపిస్తుంది.',
  didiRetry: 'మళ్ళీ ప్రయత్నించండి',
  talk: 'మాట్లాడండి',
  listening: 'వింటున్నాను…',
  thinking: 'చూస్తున్నాను…',
  needSignal: 'సిగ్నల్ వచ్చాక మాట్లాడండి',
  listen: 'వినండి',
  home: 'హోమ్',
  familyCrop: 'వర్షానికి మా పంట దెబ్బతింది',
  // deadline
  bannerLead: 'పంట నష్టం తెలియజేయడానికి మిగిలిన సమయం',
  deadlineLabel: 'బీమా కంపెనీకి తెలియజేయడానికి గడువు',
  hours72: '72 గంటలు',
  remaining: 'మిగిలిన సమయం',
  until: 'చివరి సమయం',
  srcRule: 'మూలం: PMFBY పథకం నియమం',
  // policy states
  active: 'అమలులో ఉంది',
  lapsed: 'అమలులో లేదు',
  renewSoon: 'త్వరలో రెన్యువల్',
  sumInsured: 'బీమా మొత్తం',
  whoCovered: 'ఎవరికి',
  docOnPhone: 'ఫోన్‌లో ఉంది',
  confirm: 'మీ బ్యాంకు లేదా బీమా కంపెనీతో ధృవీకరించండి',
  allPolicies: 'అన్ని బీమాలు',
  // covered
  covered: 'వర్తిస్తుంది',
  notCovered: 'వర్తించదు',
  // dates
  daysLeft: (n: number) => (n === 1 ? '1 రోజు' : `${n} రోజులు`),
  datesEmpty: 'రాబోయే తేదీలు ఏమీ లేవు. ఏదైనా గడువు వస్తే ఇక్కడ, హోమ్‌లో చూపిస్తాను.',
  // something happened
  events: { crop: 'పంట నష్టం', hospital: 'ఆసుపత్రిలో చేరారు', death: 'కుటుంబంలో మరణం', animal: 'పశువు చనిపోయింది' },
  // checklist, photos, informing
  checklistLabel: 'తెలియజేయడానికి కావలసినవి',
  checkPhotos: 'దెబ్బతిన్న పంట ఫోటోలు',
  checkReceipt: 'పంట బీమా నమోదు రసీదు',
  checkPassbook: 'బ్యాంకు పాస్‌బుక్',
  takePhoto: 'ఫోటో తీయండి',
  photosLabel: 'పంట ఫోటోలు',
  photosSaved: 'ఫోన్‌లో సేవ్ అయ్యాయి · క్యాంపస్‌కి చేరినప్పుడు వెళ్తాయి',
  photosUploading: 'క్యాంపస్ ద్వారా పంపుతోంది…',
  photosSent: 'పంపించాం · అందినట్టు జవాబు వచ్చింది',
  sampleShot: 'నమూనా ఫోటో',
  informLabel: 'బీమా కంపెనీకి తెలియజేయండి',
  informOnline: 'ఇప్పుడు పంపండి',
  informSms: 'SMS ద్వారా పంపండి',
  informQueued: 'సిగ్నల్ వచ్చాక వెళ్తుంది · ఫోన్‌లో సేవ్ అయింది',
  informSending: 'పంపుతోంది… జవాబు కోసం చూస్తున్నాను',
  informAcked: 'అందింది · బీమా కంపెనీ నుండి జవాబు వచ్చింది',
  informFailed: 'పంపలేకపోయాం · ఫోన్‌లో సేవ్ అయి ఉంది',
  retry: 'మళ్ళీ పంపండి',
  packetLabel: 'క్లెయిమ్ పత్రాలు సిద్ధం',
  packetItems: ['నష్టం తెలియజేసిన రసీదు', 'పంట ఫోటోలు (3)', 'నమోదు రసీదు', 'బ్యాంకు పాస్‌బుక్'],
  packetShow: 'పత్రాలు చూపించండి',
  notInDemoLabel: 'ఈ నమూనాలో లేదు',
  // normal mode
  offlineBand: 'సిగ్నల్ లేదు. ఈ ఫోన్‌లో సేవ్ అయినవి చూపిస్తున్నాను.',
  offlineSub: 'మాట్లాడటానికి సిగ్నల్ కావాలి. కింద బటన్లు అన్నీ పనిచేస్తాయి.',
  smsHint: 'SMS మాత్రం వెళ్తుంది: బీమా కంపెనీకి తెలియజేయవచ్చు. కింద బటన్లు అన్నీ పనిచేస్తాయి.',
  notesTitle: 'దీదీ చెప్పిన ముఖ్యమైన విషయాలు',
  notesEmpty: 'ఇంకా ఏమీ లేవు. దీదీ చెప్పే ముఖ్యమైన విషయాలు ఇక్కడ దాచి ఉంచుతాను, సిగ్నల్ లేకపోయినా కనిపిస్తాయి.',
  // sync pill (PRODUCT.md §8.6)
  syncEverywhere: 'అన్నీ సేవ్ అయ్యాయి',
  syncWaiting: (n: number) => `ఫోన్‌లో సేవ్ అయింది · ${n} వేచి ఉంది`,
  syncSending: 'పంపుతోంది…',
  syncFailed: 'పంపలేకపోయాం · మళ్ళీ ప్రయత్నిస్తాం',
  // live session (Gemini), machine draft: needs a native speaker's check
  liveConnecting: 'దీదీని కలుపుతున్నాం…',
  liveListening: 'దీదీ వింటున్నారు',
  liveYouSpeak: 'మీ మాట వింటున్నారు',
  liveReconnecting: (n: number) => `మళ్ళీ కలుపుతున్నాం · ${n}/3`,
  liveClosedSilence: 'మాట ఆగింది · మళ్ళీ దీదీని తాకండి',
  liveClosedLimit: 'సమయం అయిపోయింది · మళ్ళీ దీదీని తాకండి',
  liveClosedOffline: 'నెట్ లేదు · కార్డులు ఇక్కడే ఉన్నాయి',
  liveErr: {
    no_key: 'ప్రత్యక్ష మాట ఇప్పుడు లేదు',
    token: 'దీదీని కలపలేకపోయాం',
    network: 'నెట్ సరిగా లేదు',
    mic_denied: 'మైక్ అనుమతి లేదు',
  },
  consentTitle: 'దీదీతో నేరుగా మాట్లాడదామా?',
  consentVoice: 'మీ మాట గూగుల్ సర్వర్‌కు వెళ్తుంది. దీదీ జవాబు చెప్పడానికే.',
  consentPrivate: 'మీ ఇంటిపేరు, ఆధార్, ఖాతా నంబర్లు పంపము.',
  consentStop: 'ఎప్పుడు ఆపాలన్నా దీదీని తాకండి.',
  consentYes: 'సరే, మాట్లాడదాం',
  consentNo: 'వద్దు',
};
