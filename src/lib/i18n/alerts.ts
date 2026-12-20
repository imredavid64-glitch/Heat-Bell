import type { Action, ActionCode, DayPlan } from "@/lib/heat/recommend";

export const LANGS = ["en", "bn", "hi", "es", "tl", "sw"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  bn: "বাংলা",
  hi: "हिन्दी",
  es: "Español",
  tl: "Filipino",
  sw: "Kiswahili",
};

/**
 * Template-based alerts. Numbers and times come from the validated plan; the wording is fixed
 * per language so a translation can never change a threshold. Non-English text is a machine
 * draft: native-speaker review is listed in the README as a known gap.
 */
type Template = (p: Record<string, string | number>, period: string) => string;

const T: Record<Lang, Record<ActionCode, Template>> = {
  en: {
    hydration_breaks: (_, n) => `${n}: allow water and shade breaks.`,
    shade_short: (_, n) => `${n}: keep it in the shade and short.`,
    sensitive_indoors: (_, n) => `${n}: children with asthma or lung problems should stay indoors.`,
    move_period: (p, n) => `Move ${n} from ${p.from} to ${p.to}.`,
    hold_indoors: (_, n) => `${n}: no safe time today, hold it indoors or skip it.`,
    shorten_day: (p) => `Classrooms are not cooled: end the day at ${p.newEnd} instead of ${p.from}.`,
    consider_closure: (p) => `Classrooms are not cooled and heat is severe around ${p.hour}: consider closing or sending pupils home early.`,
  },
  bn: {
    hydration_breaks: (_, n) => `${n}: পানি ও ছায়ায় বিরতির ব্যবস্থা রাখুন।`,
    shade_short: (_, n) => `${n}: ছায়ায় এবং অল্প সময়ের জন্য করুন।`,
    sensitive_indoors: (_, n) => `${n}: হাঁপানি বা ফুসফুসের সমস্যা আছে এমন শিশুরা ঘরের ভেতরে থাকবে।`,
    move_period: (p, n) => `${n} ${p.from} থেকে সরিয়ে ${p.to}-এ নিন।`,
    hold_indoors: (_, n) => `${n}: আজ নিরাপদ সময় নেই, ঘরের ভেতরে করুন অথবা বাদ দিন।`,
    shorten_day: (p) => `শ্রেণিকক্ষ ঠান্ডা নয়: ${p.from}-এর বদলে ${p.newEnd}-এ ছুটি দিন।`,
    consider_closure: (p) => `শ্রেণিকক্ষ ঠান্ডা নয় এবং ${p.hour} নাগাদ গরম মারাত্মক: স্কুল বন্ধ বা আগে ছুটি দেওয়ার কথা ভাবুন।`,
  },
  hi: {
    hydration_breaks: (_, n) => `${n}: पानी और छाया के लिए विराम दें।`,
    shade_short: (_, n) => `${n}: छाया में और थोड़े समय के लिए करें।`,
    sensitive_indoors: (_, n) => `${n}: दमा या फेफड़ों की समस्या वाले बच्चे अंदर रहें।`,
    move_period: (p, n) => `${n} को ${p.from} से ${p.to} पर ले जाएँ।`,
    hold_indoors: (_, n) => `${n}: आज कोई सुरक्षित समय नहीं है, इसे अंदर करें या छोड़ दें।`,
    shorten_day: (p) => `कक्षाएँ ठंडी नहीं हैं: ${p.from} की जगह ${p.newEnd} पर छुट्टी करें।`,
    consider_closure: (p) => `कक्षाएँ ठंडी नहीं हैं और ${p.hour} के आसपास गर्मी गंभीर है: स्कूल बंद करने या जल्दी छुट्टी देने पर विचार करें।`,
  },
  es: {
    hydration_breaks: (_, n) => `${n}: permita pausas para beber agua y buscar sombra.`,
    shade_short: (_, n) => `${n}: hágalo a la sombra y por poco tiempo.`,
    sensitive_indoors: (_, n) => `${n}: los niños con asma o problemas pulmonares deben quedarse adentro.`,
    move_period: (p, n) => `Mueva ${n} de las ${p.from} a las ${p.to}.`,
    hold_indoors: (_, n) => `${n}: hoy no hay un horario seguro; hágalo adentro u omítalo.`,
    shorten_day: (p) => `Las aulas no tienen refrigeración: termine la jornada a las ${p.newEnd} en lugar de las ${p.from}.`,
    consider_closure: (p) => `Las aulas no tienen refrigeración y el calor es severo hacia las ${p.hour}: considere cerrar o enviar a los alumnos a casa.`,
  },
  tl: {
    hydration_breaks: (_, n) => `${n}: magbigay ng pahinga para uminom ng tubig at sumilong.`,
    shade_short: (_, n) => `${n}: gawin sa lilim at sandali lang.`,
    sensitive_indoors: (_, n) => `${n}: ang mga batang may hika o sakit sa baga ay manatili sa loob.`,
    move_period: (p, n) => `Ilipat ang ${n} mula ${p.from} papuntang ${p.to}.`,
    hold_indoors: (_, n) => `${n}: walang ligtas na oras ngayon, gawin sa loob o laktawan.`,
    shorten_day: (p) => `Walang aircon ang mga silid-aralan: tapusin ang klase nang ${p.newEnd} imbes na ${p.from}.`,
    consider_closure: (p) => `Walang aircon ang mga silid-aralan at matindi ang init mga ${p.hour}: pag-isipang magsara o paunahing pauwiin ang mga mag-aaral.`,
  },
  sw: {
    hydration_breaks: (_, n) => `${n}: ruhusu mapumziko ya kunywa maji na kukaa kivulini.`,
    shade_short: (_, n) => `${n}: fanyeni kivulini na kwa muda mfupi.`,
    sensitive_indoors: (_, n) => `${n}: watoto wenye pumu au matatizo ya mapafu wabaki ndani.`,
    move_period: (p, n) => `Hamisha ${n} kutoka ${p.from} hadi ${p.to}.`,
    hold_indoors: (_, n) => `${n}: leo hakuna muda salama, fanyeni ndani au ruka.`,
    shorten_day: (p) => `Madarasa hayana ubaridi: maliza siku saa ${p.newEnd} badala ya ${p.from}.`,
    consider_closure: (p) => `Madarasa hayana ubaridi na joto ni kali karibu saa ${p.hour}: fikiria kufunga shule au kuwaruhusu wanafunzi mapema.`,
  },
};

const HEADLINES: Record<Lang, [string, string, string, string, string]> = {
  en: [
    "Normal school day",
    "Caution: add water and shade breaks",
    "High risk: no vigorous outdoor activity",
    "Severe: keep everyone indoors",
    "Extreme air pollution: keep everyone indoors",
  ],
  bn: [
    "স্বাভাবিক স্কুল দিবস",
    "সতর্কতা: পানি ও ছায়ায় বিরতি দিন",
    "উচ্চ ঝুঁকি: কোনো কঠোর বাইরের কার্যক্রম নয়",
    "মারাত্মক: সবাইকে ঘরের ভেতরে রাখুন",
    "চরম বায়ুদূষণ: সবাইকে ঘরের ভেতরে রাখুন",
  ],
  hi: [
    "सामान्य स्कूल दिन",
    "सावधानी: पानी और छाया के विराम दें",
    "उच्च जोखिम: कोई कठोर बाहरी गतिविधि नहीं",
    "गंभीर: सभी को अंदर रखें",
    "अत्यधिक वायु प्रदूषण: सभी को अंदर रखें",
  ],
  es: [
    "Día escolar normal",
    "Precaución: agregue pausas de agua y sombra",
    "Riesgo alto: sin actividad física intensa al aire libre",
    "Severo: mantenga a todos adentro",
    "Contaminación extrema: mantenga a todos adentro",
  ],
  tl: [
    "Karaniwang araw ng klase",
    "Ingat: magdagdag ng pahinga para sa tubig at lilim",
    "Mataas na panganib: walang matinding gawain sa labas",
    "Malubha: panatilihin ang lahat sa loob",
    "Matinding polusyon sa hangin: panatilihin ang lahat sa loob",
  ],
  sw: [
    "Siku ya kawaida ya shule",
    "Tahadhari: ongeza mapumziko ya maji na kivuli",
    "Hatari kubwa: hakuna mazoezi makali nje",
    "Kali: wabakize wote ndani",
    "Uchafuzi mkubwa wa hewa: wabakize wote ndani",
  ],
};

const CLOSURE_HEADLINE: Record<Lang, string> = {
  en: "Dangerous heat: consider closing or sending pupils home",
  bn: "বিপজ্জনক গরম: স্কুল বন্ধ বা শিক্ষার্থীদের বাড়ি পাঠানোর কথা ভাবুন",
  hi: "खतरनाक गर्मी: स्कूल बंद करने या बच्चों को घर भेजने पर विचार करें",
  es: "Calor peligroso: considere cerrar o enviar a los alumnos a casa",
  tl: "Mapanganib na init: pag-isipang magsara o pauwiin ang mga mag-aaral",
  sw: "Joto hatari: fikiria kufunga shule au kuwarudisha wanafunzi nyumbani",
};

export function isLang(x: string | null | undefined): x is Lang {
  return !!x && (LANGS as readonly string[]).includes(x);
}

export function renderAction(a: Action, lang: Lang): string {
  return T[lang][a.code](a.params, a.period ?? "");
}

export function renderHeadline(plan: DayPlan, lang: Lang): string {
  if (plan.actions.some((a) => a.code === "consider_closure")) return CLOSURE_HEADLINE[lang];
  return HEADLINES[lang][plan.peakLevel];
}

export interface Alert {
  lang: Lang;
  headline: string;
  lines: string[];
}

export function renderAlert(plan: DayPlan, lang: Lang): Alert {
  return {
    lang,
    headline: renderHeadline(plan, lang),
    lines: plan.actions.map((a) => renderAction(a, lang)),
  };
}

/** Plain text for SMS / WhatsApp / a printed notice. */
export function alertToText(plan: DayPlan, lang: Lang, schoolName = plan.school): string {
  const a = renderAlert(plan, lang);
  return [`${schoolName}, ${plan.date}`, a.headline, ...a.lines.map((l) => `- ${l}`)].join("\n");
}
