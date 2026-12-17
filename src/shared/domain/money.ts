export function ehCentavosInteiro(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 0;
}

export function arredondarMeioCentavoParaCima(
  numerador: number,
  denominador: number,
): number {
  if (
    !Number.isInteger(numerador) ||
    numerador < 0 ||
    !Number.isInteger(denominador) ||
    denominador <= 0
  ) {
    throw new Error("Parâmetros de arredondamento inválidos.");
  }

  return Math.floor((numerador * 2 + denominador) / (2 * denominador));
}
