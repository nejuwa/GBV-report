export const ETHIOPIA_GBV_KPIS = [
  {
    id: 'partner_violence',
    value: '35%',
    progress: 35,
    source: '2024–25 EDHS / UN Women',
    color: 'from-cyan-400 to-indigo-500',
    en: {
      label: 'Intimate Partner Violence',
      detail: 'Ever-married women (ages 15–49) experiencing physical, emotional, or sexual violence.',
    },
    am: {
      label: 'በትዳር አጋር የሚፈጸም ጥቃት',
      detail: 'ዕድሜያቸው 15–49 ከሆኑ ሴቶች መካከል አካላዊ፣ ስነ-ልቦናዊ ወይም ፆታዊ ጥቃት የደረሰባቸው።',
    },
    om: {
      label: 'Jalqabaa fi obboleessa hidhaa',
      detail: 'Dubartoota umuri waggaa 15–49 ta’an hidhaa qaama, sammuu fi saaxiizii argatan.',
    },
  },
  {
    id: 'fgm_decline',
    value: '48.5%',
    progress: 48.5,
    source: '2024–25 EDHS (↓ from 65%)',
    color: 'from-emerald-400 to-cyan-500',
    en: {
      label: 'FGM/C Prevalence (Declining)',
      detail: 'Down from 65% in 2016/2020 — reflecting measurable national legal & community progress.',
    },
    am: {
      label: 'የሴት ልጅ ግርዛት (በመቀነስ ላይ)',
      detail: 'በ2016 ከነበረው 65% ወደ 48.5% ዝቅ ብሏል — አበረታች ብሔራዊ ለውጥ።',
    },
    om: {
      label: 'FGM/C (Ni’ataa jira)',
      detail: 'Gara 65% yoo ta’e gadii 48.5% ta’e — milkaa’a seeraa fi hawaasaa mul’ata.',
    },
  },
  {
    id: 'response_need',
    value: '5.8M',
    progress: 78,
    source: 'Ethiopia GBV AoR',
    color: 'from-indigo-400 to-violet-500',
    en: {
      label: 'People Needing GBV Services',
      detail: 'Nationwide prevention & response need across all 12 regions and 2 city administrations.',
    },
    am: {
      label: 'የGBV ድጋፍ የሚያስፈልጋቸው',
      detail: 'በ12ቱ ክልሎችና በ2ቱ የከተማ አስተዳደሮች የመከላከልና ምላሽ አገልግሎት የሚሹ።',
    },
    om: {
      label: 'Namni tajaajila GBV barbaadu',
      detail: 'Naannoo 12 fi bulchiinsa gubbaa 2 keessatti tajaajila ittisa fi deebii barbaachisa ture.',
    },
  },
  {
    id: 'pep_window',
    value: '72h',
    progress: 100,
    source: 'National HIV & GBV Guideline',
    color: 'from-rose-400 to-amber-400',
    en: {
      label: 'Critical HIV PEP Window',
      detail: 'Free One-Stop Center medical care & HIV Post-Exposure Prophylaxis within 72 hours.',
    },
    am: {
      label: 'አስቸኳይ የHIV PEP ጊዜ',
      detail: 'ጥቃት በደረሰ በ72 ሰዓታት ውስጥ በአንድ-ማዕከል ነፃ የHIV መከላከያ መድኃኒት።',
    },
    om: {
      label: 'Yeroon HIV PEP olaanaa',
      detail: 'Sa’aatii 72 keessatti namni hidhaate tajaajila bilisaa fi ittisa HIV argata.',
    },
  },
];

export const GBV_FORMS_AND_LAWS = [
  {
    id: 'ipv',
    targetTab: 'report',
    en: {
      title: 'Intimate Partner & Domestic Violence',
      law: 'FDRE Constitution Art. 35(4) & Criminal Code Arts. 564 / 555',
      summary: 'Physical, emotional, or controlling abuse by a spouse or partner is a crime.',
      examples: 'Hitting, threats, forced isolation, or destroying personal property.',
    },
    am: {
      title: 'በትዳር አጋር እና በቤት ውስጥ የሚፈጸም ጥቃት',
      law: 'የኢፌዴሪ ሕገ መንግሥት አንቀጽ 35(4) እና የወንጀል ሕግ አንቀጽ 564 / 555',
      summary: 'በትዳር አጋር የሚፈጸም አካላዊ፣ ስነ-ልቦናዊ ወይም የቁጥጥር ጥቃት በሕግ ያስቀጣል።',
      examples: 'ድብደባ፣ ማስፈራሪያ፣ ከቤተሰብ መነጠል ወይም ንብረት ማውደም።',
    },
    om: {
      title: 'Jalqabaa fi obboleessa hidhaa',
      law: 'Seera Tumsa FDRE Art. 35(4) fi Koodii Jalqabaa Art. 564 / 555',
      summary: 'Hidhannoo jalqabaa fi obboleessa seeraan cinaaxxe.',
      examples: 'Hidhata, shakkisa, addaan fooyyuu, ykn qabeenya balleessa.',
    },
  },
  {
    id: 'sexual',
    targetTab: 'sos',
    en: {
      title: 'Sexual Violence & 72-Hour Medical Emergency',
      law: 'Criminal Code Arts. 620–628 (No police report needed for care)',
      summary: 'Free forensic care, HIV PEP (within 72h), and emergency contraception (120h) at One-Stop Centers.',
      examples: 'Rape, sexual assault, or coerced sexual acts.',
    },
    am: {
      title: 'ፆታዊ ጥቃት እና የ72 ሰዓት አስቸኳይ ሕክምና',
      law: 'የወንጀል ሕግ አንቀጽ 620–628 (ሕክምና ለማግኘት የፖሊስ ወረቀት አያስፈልግም)',
      summary: 'በአንድ-ማዕከላት ነፃ ሕክምና፣ የHIV PEP (በ72 ሰዓት) እና የድንገተኛ እርግዝና መከላከያ (በ120 ሰዓት)።',
      examples: 'አስገድዶ መድፈር ወይም ማንኛውም ያለፈቃድ የሚፈጸም ፆታዊ ጥቃት።',
    },
    om: {
      title: 'Hidhaa saaxiizii & emergency sa’aatii 72',
      law: 'Koodii Jalqabaa Art. 620–628 (tajaajila obsaaf ragaa poolisii hin barbaachisu)',
      summary: 'Tajaajila araaraa bilisaa, HIV PEP (sa’aatii 72 keessatti), akkasumas malammoo ittisa hidhaa (sa’aatii 120 keessatti) dhaabbata labsiiwwan tokkootti',
      examples: 'Waldeessuu, hidhaa saaxiizii, ykn gochawwan saaxiizii hayyama hin qabne.',
    },
  },
  {
    id: 'htp',
    targetTab: 'legal',
    en: {
      title: 'Harmful Traditional Practices (FGM/C & Child Marriage)',
      law: 'Criminal Code Arts. 565–569 & Revised Family Code Art. 7',
      summary: 'FGM/C is strictly criminalized and the legal minimum age of marriage is 18.',
      examples: 'Forced early marriage, abduction, or female genital cutting.',
    },
    am: {
      title: 'ጎጂ ልማዳዊ ድርጊቶች (FGM እና ያለዕድሜ ጋብቻ)',
      law: 'የወንጀል ሕግ አንቀጽ 565–569 እና የተሻሻለው የቤተሰብ ሕግ አንቀጽ 7',
      summary: 'የሴት ልጅ ግርዛት በወንጀል የተከለከለ ሲሆን ዝቅተኛው የጋብቻ ዕድሜ 18 ዓመት ነው።',
      examples: 'ያለዕድሜ ጋብቻ፣ ጠለፋ ወይም የሴት ልጅ ግርዛት።',
    },
    om: {
      title: 'Herrega aadaa cimaa (FGM/C fi fuudhaa daccii)',
      law: 'Koodii Jalqabaa Art. 565–569 fi Koodii Maatii Haaromsifame Art. 7',
      summary: 'FGM/C seeraan cinaaxxe; umuriin seeraa gad aanaa fuudhaaf waggaa 18 dha.',
      examples: 'Fuudhaa demmajjii dirqisiifame, hamilee, ykn cuttii dubartii.',
    },
  },
  {
    id: 'workplace',
    targetTab: 'legal',
    en: {
      title: 'Workplace & Economic Harassment',
      law: 'Labour Proclamation No. 1156/2019 Art. 14(1)(h)',
      summary: 'Workplace sexual harassment is prohibited; survivors may leave with full severance and compensation.',
      examples: 'Quid-pro-quo demands, hostile harassment, or withholding wages.',
    },
    am: {
      title: 'በሥራ ቦታ የሚፈጸም ትንኮሳ እና የኢኮኖሚ በደል',
      law: 'የአሠሪና ሠራተኛ አዋጅ ቁጥር 1156/2011 አንቀጽ 14(1)(h)',
      summary: 'በሥራ ቦታ ወሲባዊ ትንኮሳ የተከለከለ ሲሆን ተጎጂዎች ሙሉ ካሳ የማግኘት መብት አላቸው።',
      examples: 'በሥራ ምክንያት የሚቀርብ ወሲባዊ ጥያቄ ወይም ደመወዝ መከልከል።',
    },
    om: {
      title: 'Hidhannoo-iddoo humnaa fi balaa dinagdee',
      law: 'Labsii Hojii Lakkoofsa 1156/2019 Art. 14(1)(h)',
      summary: 'Hidhannoo-iddoo humnaa saaxiizii iddoo humnaa irratti dhorkameera.',
      examples: 'Gaaffii proving quid-pro-quo, hidhaa iraa, ykn wages dhorkaa.',
    },
  },
  {
    id: 'tfgbv',
    targetTab: 'report',
    en: {
      title: 'Technology-Facilitated GBV (TFGBV)',
      law: 'Sept 2025 National GBV Guideline & Proclamation No. 1321/2024',
      summary: 'Cyberstalking, sextortion, doxing, and non-consensual image sharing are punishable.',
      examples: 'Online blackmail, fake accounts, or sharing private photos without consent.',
    },
    am: {
      title: 'በቴክኖሎጂ የሚፈጸም ጥቃት (TFGBV)',
      law: 'መስከረም 2018 ብሔራዊ የGBV መመሪያ እና አዋጅ ቁጥር 1321/2016',
      summary: 'በበይነመረብ ማስፈራራት፣ የግል ምስሎችን ያለፈቃድ ማሰራጨት እና ክትትል በሕግ ያስቀጣል።',
      examples: 'የግል ፎቶዎችን በመጠቀም ማስፈራራት ወይም የግል መረጃን ማጋለጥ።',
    },
    om: {
      title: 'GBV Technology-Facilitated (TFGBV)',
      law: 'Seera GBV Naannoo Sadoome 2025 fi Proclamation Lakkoofsa 1321/2024',
      summary: 'Cyberstalking, sextortion, doxing fi sharing picture dhiifameen seeraan himaatan.',
      examples: 'Blackmail online, herrega fake, ykn photos dhuunfaa hayyama hin qabne sharing.',
    },
  },
];

export const OSC_PILLARS = [
  {
    step: '01',
    en: { title: 'Medical Care (PEP)', desc: 'Free 72h HIV PEP, trauma care & forensic exam' },
    am: { title: 'ሕክምና (HIV PEP)', desc: 'ነፃ የ72 ሰዓት PEP፣ ድንገተኛ ሕክምና እና ምርመራ' },
    om: { title: 'Tajaajila fayyaa (PEP)', desc: 'HIV PEP bilisaa sa’aatii 72, tajaajila hidhaa, akkasumas malammoo himaa' },
  },
  {
    step: '02',
    en: { title: 'Psychosocial Support', desc: 'Trauma-informed confidential counseling' },
    am: { title: 'የስነ-ልቦና ድጋፍ', desc: 'ሚስጥራዊ የምክር እና የማገገም አገልግሎት' },
    om: { title: 'Deeggarsa sammu', desc: 'Marsariitii addaa' },
  },
  {
    step: '03',
    en: { title: 'Free Legal Aid (EWLA)', desc: 'Pro-bono legal advice & court representation' },
    am: { title: 'ነፃ የሕግ ድጋፍ (EWLA)', desc: 'ነፃ የሕግ ምክር እና የፍርድ ቤት ውክልና' },
    om: { title: 'Deeggarsa seeraa bilisaa (EWLA)', desc: 'Gorsa seeraa pro-bono fi edajaa wijjiirama' },
  },
  {
    step: '04',
    en: { title: 'Police Protection Desk', desc: 'Specialized Women & Child Protection unit' },
    am: { title: 'የፖሊስ ጥበቃ ክፍል', desc: 'ልዩ የሴቶችና ሕፃናት ጥበቃ ፖሊስ አገልግሎት' },
    om: { title: 'Daandii eeggaa poolisii', desc: 'Akkaataa eeggaa dubartii fi daccii addaa' },
  },
];
