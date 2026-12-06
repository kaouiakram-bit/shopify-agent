/** Lecture orale des nombres en darija marocaine (les sous-titres gardent les chiffres). */
const UNITS = ["", "واحد", "جوج", "تلاتة", "ربعة", "خمسة", "ستة", "سبعة", "تمنية", "تسعود"];
const TEENS: Record<number, string> = { 10: "عشرة", 11: "حداش", 12: "طناش", 13: "تلطاش", 14: "ربعطاش", 15: "خمسطاش", 16: "سطاش", 17: "سبعطاش", 18: "تمنطاش", 19: "تسعطاش" };
const TENS = ["", "", "عشرين", "تلاتين", "ربعين", "خمسين", "ستين", "سبعين", "تمانين", "تسعين"];
const HUNDREDS = ["", "مية", "ميتين", "تلت مية", "ربع مية", "خمس مية", "ست مية", "سبع مية", "تمن مية", "تسع مية"];
const UNIT_IN_COMPOUND = ["", "واحد", "جوج", "تلاتة", "ربعة", "خمسة", "ستة", "سبعة", "تمنية", "تسعة"];

function below100(n: number): string {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n];
  const t = Math.floor(n / 10);
  const u = n % 10;
  return u ? `${UNIT_IN_COMPOUND[u]} و${TENS[t]}` : TENS[t];
}

function below1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (!h) return below100(r);
  return r ? `${HUNDREDS[h]} و${below100(r)}` : HUNDREDS[h];
}

export function darijaNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) return String(n);
  if (n === 0) return "صفر";
  const th = Math.floor(n / 1000);
  const r = n % 1000;
  let head = "";
  if (th === 1) head = "ألف";
  else if (th === 2) head = "ألفين";
  else if (th > 2 && th < 11) head = `${below100(th)} آلاف`;
  else if (th >= 11) head = `${below1000(th)} ألف`;
  if (!head) return below1000(r);
  return r ? `${head} و${below1000(r)}` : head;
}

export function spokenDarija(text: string): string {
  return text.replace(/\d+/g, (m) => darijaNumber(Number(m)));
}
