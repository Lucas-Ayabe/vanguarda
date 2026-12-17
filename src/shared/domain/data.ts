const PADRAO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function ehDataAAAA_MM_DD(valor: string): boolean {
  if (!PADRAO_DATA.test(valor)) {
    return false;
  }

  const [ano, mes, dia] = valor.split("-").map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  );
}

export function somandoDias(data: string, dias: number): string {
  if (!ehDataAAAA_MM_DD(data)) {
    throw new Error("Data no formato AAAA-MM-DD inválida.");
  }

  if (!Number.isInteger(dias)) {
    throw new Error("Quantidade de dias inválida.");
  }

  const [ano, mes, dia] = data.split("-").map(Number);
  const novaData = new Date(Date.UTC(ano, mes - 1, dia + dias));

  return novaData.toISOString().slice(0, 10);
}

export function dataAtualBrasilia(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
