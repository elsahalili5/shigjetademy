import type { ModuleCopy, ModuleSlug } from './modules'

/** The modules' copy in Albanian, by slug; the English lives beside each module in modules.ts */
export const MODULES_SQ: Record<ModuleSlug, ModuleCopy> = {
  'organization-profile': {
    name: 'Profili i organizatës',
    tagline: 'Emri, të dhënat dhe identiteti i shkollës suaj në një vend.',
    intro: 'Mbani të përditësuara të dhënat që shohin familjet dhe stafi: emrin e organizatës, kontaktet, shtetin dhe monedhën.',
    does: ['Emri, lloji dhe të dhënat e kontaktit', 'Shteti dhe monedha për faturat', 'Logoja dhe ngjyrat në dokumente'],
    who: [{ role: 'Pronarët', text: 'Mbajnë të sakta të dhënat e organizatës.' }],
  },
  locations: {
    name: 'Vendndodhjet dhe departamentet',
    tagline: 'Çdo ndërtesë, sallë dhe departament që drejton shkolla juaj.',
    intro: 'Shtoni vendet ku jepni mësim dhe departamentet sipas të cilave jeni organizuar, që oraret dhe grupet të dinë ku bëjnë pjesë.',
    does: ['Vendndodhjet me sallat dhe kapacitetin e tyre', 'Departamentet me ligjëruesit dhe kurset e tyre', 'Salla gati për orarin'],
    who: [{ role: 'Pronarët & administratorët', text: 'Përcaktojnë ku zhvillohet mësimi.' }],
  },
  'academic-periods': {
    name: 'Periudhat akademike',
    tagline: 'Vitet, semestrat dhe pushimet që ndjek çdo modul.',
    intro: 'Përcaktoni një herë vitin shkollor, semestrat dhe pushimet. Grupet, oraret, notat dhe faturat ndjekin të gjitha të njëjtin kalendar.',
    does: ['Vitet shkollore dhe semestrat', 'Festat dhe pushimet', 'Semestri aktual i caktuar për të gjithë'],
    who: [{ role: 'Pronarët & administratorët', text: 'Planifikojnë vitin para se të fillojë.' }],
  },
  students: {
    name: 'Nxënësit & regjistrimi',
    tagline: 'Një kartelë për çdo nxënës, që nga interesimi i parë.',
    intro: 'Çdo nxënës ka një profil të vetëm me kontaktet e familjes, klasat dhe historikun. Regjistrojeni një herë dhe çdo modul tjetër e di kush është.',
    does: ['Profilet e nxënësve me kontaktet e familjes dhe të emergjencës', 'Regjistrimi në kurse, klasa dhe grupe', 'Kufijtë e vendeve dhe listat e klasave në kohë reale', 'Statusi në pritje, i regjistruar dhe i tërhequr'],
    who: [
      { role: 'Administratorët', text: 'Regjistrojnë nxënës të rinj dhe mbajnë kartelat të përditësuara.' },
      { role: 'Mësuesit', text: 'Shohin kush është në çdo klasë para orës së parë.' },
      { role: 'Prindërit', text: 'Kontrollojnë klasat dhe të dhënat e kontaktit të fëmijës.' },
    ],
  },
  lecturers: {
    name: 'Ligjëruesit',
    tagline: 'Stafi juaj mësimor, me çfarë dhe ku jep mësim.',
    intro: 'Çdo ligjërues ka një profil me kurset dhe grupet që jep, që oraret dhe regjistrat të dinë kush është në sallë.',
    does: ['Profilet e ligjëruesve dhe të dhënat e kontaktit', 'Kurset dhe grupet që jep çdo ligjërues', 'Orari i tyre personal'],
    who: [
      { role: 'Pronarët & administratorët', text: 'Shtojnë ligjërues dhe u caktojnë grupet.' },
      { role: 'Ligjëruesit', text: 'Shohin çfarë japin këtë semestër.' },
    ],
  },
  courses: {
    name: 'Kurset',
    tagline: 'Përcaktoni çfarë jepni, pastaj ndajeni në grupet që drejtoni.',
    intro: 'Krijoni kurse me nivelet dhe semestrat e tyre, hapni grupe për secilin dhe caktoni mësues dhe salla. Gjithçka tjetër në panel varet nga këto grupe.',
    does: ['Kurse me nivele, semestra dhe përshkrime', 'Grupe me mësuesin, sallën dhe kapacitetin e tyre', 'Gjendjet e hapur, plot dhe e mbyllur', 'Zhvendosja e nxënësve mes grupeve'],
    who: [
      { role: 'Pronarët', text: 'Hapin grupe të reja dhe shohin sa plot është secili.' },
      { role: 'Mësuesit', text: 'Shohin grupet dhe kurset që japin.' },
    ],
  },
  groups: {
    name: 'Grupet',
    tagline: 'Klasat që zhvilloni realisht, me nxënësit dhe ligjëruesin e tyre.',
    intro: 'Hapni grupe për çdo kurs me një ligjërues, një sallë dhe një kufi vendesh. Nxënësit, regjistrat dhe notat varen të gjitha nga grupi.',
    does: ['Grupe për çdo kurs me ligjërues dhe sallë', 'Kufijtë e vendeve dhe listat e klasave në kohë reale', 'Zhvendosja e nxënësve mes grupeve'],
    who: [
      { role: 'Administratorët', text: 'Hapin grupe dhe i plotësojnë.' },
      { role: 'Ligjëruesit', text: 'Shohin kush është në secilin nga grupet e tyre.' },
    ],
  },
  schedule: {
    name: 'Orari',
    tagline: 'Ndërtoni javën një herë, me salla dhe mësues.',
    intro: 'Vendosni çdo grup në orarin javor. Përplasjet mes sallave dhe mësuesve shfaqen ndërsa planifikoni, dhe çdo orë merr regjistrin e vet.',
    does: ['Oraret sipas grupit, mësuesit dhe sallës', 'Paralajmërime për përplasje sallash dhe mësuesish', 'Orë të përsëritura dhe të njëhershme', 'Orar personal për çdo mësues dhe nxënës'],
    who: [
      { role: 'Administratorët', text: 'Planifikojnë orarin e semestrit dhe rregullojnë përplasjet.' },
      { role: 'Mësuesit', text: 'Shohin ku dhe kur japin mësim sot.' },
      { role: 'Nxënësit', text: 'E dinë orën e radhës pa pyetur.' },
    ],
  },
  lessons: {
    name: 'Orët mësimore',
    tagline: 'Çfarë mbulon çdo orë, e planifikuar më parë dhe e shënuar më pas.',
    intro: 'Planifikoni temën e çdo ore dhe shënoni çfarë u mbulua, që kushdo që zëvendëson të dijë ku është grupi.',
    does: ['Planet e mësimit për çdo orë', 'Çfarë u mbulua, e shënuar pas orës', 'Historiku i orëve për çdo grup'],
    who: [
      { role: 'Ligjëruesit', text: 'Planifikojnë orët dhe ndjekin programin.' },
      { role: 'Administratorët', text: 'Shohin ku ka arritur çdo grup.' },
    ],
  },
  materials: {
    name: 'Materialet mësimore',
    tagline: 'Ndani shënime, skedarë dhe lidhje me grupin e duhur.',
    intro: 'Mësuesit ngarkojnë materiale në një kurs ose grup, dhe nxënësit i gjejnë në një vend në vend që t’i kërkojnë nëpër biseda dhe emaile.',
    does: ['Skedarë, shënime dhe lidhje për kurs ose grup', 'Të organizuara sipas njësisë ose javës', 'Nxënësit shohin vetëm materialet e grupeve të tyre'],
    who: [
      { role: 'Mësuesit', text: 'Ndajnë materialet një herë me gjithë grupin.' },
      { role: 'Nxënësit', text: 'Gjejnë çdo material në një vend.' },
    ],
  },
  assignments: {
    name: 'Detyrat',
    tagline: 'Detyra shtëpie dhe punime, të caktuara, të dorëzuara dhe të vlerësuara.',
    intro: 'Caktoni detyra për një grup me afat, mblidhni atë që dorëzojnë nxënësit dhe vlerësojeni në një vend.',
    does: ['Detyra për grup me afate', 'Dorëzimet të mbledhura në një vend', 'Notat dërgohen në regjistrin e notave'],
    who: [
      { role: 'Ligjëruesit', text: 'Caktojnë dhe vlerësojnë detyrat.' },
      { role: 'Nxënësit', text: 'Shohin çfarë ka afat dhe e dorëzojnë.' },
    ],
  },
  tests: {
    name: 'Testet',
    tagline: 'Caktoni teste për një grup dhe regjistroni rezultatet.',
    intro: 'Krijoni teste dhe detyra për një grup, caktoni datat dhe regjistroni rezultatet që shkojnë drejt në regjistrin e notave.',
    does: ['Teste dhe detyra për grup', 'Afatet në orarin e nxënësit', 'Rezultatet regjistrohen drejt në nota'],
    who: [
      { role: 'Mësuesit', text: 'Caktojnë një test dhe regjistrojnë notat në një vend.' },
      { role: 'Nxënësit', text: 'Shohin çfarë vjen dhe si ia dolën.' },
    ],
  },
  attendance: {
    name: 'Prezenca',
    tagline: 'Një regjistër për çdo orë që plotësohet për pak sekonda.',
    intro: 'Mësuesit shënojnë i pranishëm, mungon ose me vonesë direkt nga orari i tyre. Prezenca grumbullohet për çdo nxënës dhe grup, pa asgjë për t’u shkruar më vonë.',
    does: ['Regjistrat e orëve: i pranishëm, mungon, me vonesë', 'Historiku i prezencës për nxënës dhe grup', 'Përqindjet e prezencës nëpër klasa', 'Mungesat të dukshme për prindërit'],
    who: [
      { role: 'Mësuesit', text: 'Marrin regjistrin në klasë, për pak sekonda.' },
      { role: 'Pronarët', text: 'Vënë re rënien e prezencës në çdo grup.' },
      { role: 'Prindërit', text: 'Shohin kur fëmija ka munguar në një orë.' },
    ],
  },
  grades: {
    name: 'Notat',
    tagline: 'Një regjistër notash që plotësohet vetë gjatë semestrit.',
    intro: 'Notat regjistrohen sapo bëhen vlerësimet. Regjistri i çdo nxënësi mbetet i përditësuar, që raportet e fundit të semestrit të dalin nga të dhënat që keni tashmë.',
    does: ['Regjistra notash për grup dhe për nxënës', 'Vlerësime, teste dhe punime', 'Komentet e mësuesit pranë çdo note'],
    who: [
      { role: 'Mësuesit', text: 'Regjistrojnë notat ndërsa vlerësojnë.' },
      { role: 'Nxënësit & prindërit', text: 'Ndjekin përparimin gjatë semestrit.' },
    ],
  },
  payments: {
    name: 'Pagesat & faturimi',
    tagline: 'Dijeni gjithmonë kush ka paguar, kujt i ka ardhur afati dhe kush është me vonesë.',
    intro: 'Caktoni tarifën një herë për kurs ose grup dhe faturoni çdo nxënës të regjistruar nga e njëjta kartelë. Statusi i pagesës qëndron pranë çdo nxënësi.',
    does: ['Planet e tarifave për kurs ose grup', 'Fatura për nxënës, muaj ose semestër', 'Statusi paguar, në afat dhe me vonesë me një shikim', 'Kujtesa pagese për familjet'],
    who: [
      { role: 'Pronarët & administratorët', text: 'Shohin të ardhurat e këtij muaji dhe ndjekin pagesat e vonuara.' },
      { role: 'Prindërit', text: 'Kontrollojnë sa detyrohen dhe sa kanë paguar.' },
    ],
  },
  'financial-records': {
    name: 'Të dhënat financiare',
    tagline: 'Çdo pagesë dhe shpenzim, i mbajtur në rregull.',
    intro: 'Një regjistër i parave që hyjnë dhe dalin, i ndërtuar nga pagesat që merrni tashmë.',
    does: ['Të ardhurat nga çdo pagesë', 'Shpenzimet dhe rimbursimet', 'Të dhëna gati për kontabilistin tuaj'],
    who: [{ role: 'Pronarët', text: 'E dinë si qëndrojnë paratë.' }],
  },
  performance: {
    name: 'Performanca & raportet',
    tagline: 'Raporte përparimi të ndërtuara nga notat e regjistruara.',
    intro: 'Notat dhe prezenca bashkohen në raporte përparimi për çdo nxënës dhe në një pasqyrë se si po ecën çdo grup.',
    does: ['Raporte përparimi për nxënës dhe semestër', 'Pasqyra të grupeve dhe kurseve', 'Prezenca dhe notat krah për krah', 'Raporte të dërguara te familjet nga paneli'],
    who: [
      { role: 'Pronarët', text: 'Shohin me një shikim si po ecën çdo klasë.' },
      { role: 'Mësuesit', text: 'Shkruajnë raporte pa filluar nga e para.' },
      { role: 'Prindërit', text: 'Marrin një pamje të qartë të përparimit.' },
    ],
  },
  messages: {
    name: 'Mesazhet',
    tagline: 'Arrini nxënësit, prindërit dhe stafin nga i njëjti vend.',
    intro: 'Dërgoni mesazhe te një familje, një grup i tërë ose te çdo mësues, nga i njëjti panel që mban klasat, notat dhe faturat e tyre.',
    does: ['Mesazhe për nxënësit, prindërit dhe stafin', 'Dërgoni te një person, një grup ose te të gjithë', 'Njoftime dhe kujtesa'],
    who: [
      { role: 'Administratorët', text: 'Dërgojnë njoftime për gjithë shkollën.' },
      { role: 'Mësuesit', text: 'U shkruajnë grupeve dhe familjeve të tyre.' },
    ],
  },
}
