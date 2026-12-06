export const theme = {
  gold: "#d8b46a",
  goldSoft: "rgba(216,180,106,0.55)",
  ink: "#0b1420",
  majorelle: "#1f3d7a",
  terracotta: "#b5562f",
  ivory: "#f6efe1",
  kufi: '"Noto Kufi Arabic", "Amiri", sans-serif',
  naskh: '"Noto Naskh Arabic", "Amiri", serif',
  amiri: '"Amiri", "Noto Naskh Arabic", serif',
};

export const toArabicDigits = (n: number | string) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
