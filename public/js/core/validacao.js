// Validações e normalizações puras (sem navegador, sem Firebase).

export function somenteDigitos(texto) {
  return String(texto ?? '').replace(/\D/g, '');
}

function digitoCpf(digitos, tamanho) {
  let soma = 0;
  for (let i = 0; i < tamanho; i++) soma += Number(digitos[i]) * (tamanho + 1 - i);
  const resto = (soma * 10) % 11;
  return resto === 10 ? 0 : resto;
}

export function cpfValido(cpf) {
  const d = somenteDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  return digitoCpf(d, 9) === Number(d[9]) && digitoCpf(d, 10) === Number(d[10]);
}

export function formatarCpf(cpf) {
  if (!cpfValido(cpf)) return cpf;
  const d = somenteDigitos(cpf);
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function calcularIdade(nascimento, hoje) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nascimento ?? '');
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null;
  let idade = hoje.getFullYear() - ano;
  if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) idade--;
  return idade < 0 ? null : idade;
}

export function normalizarBusca(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[.\-()/]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function parseValorBR(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (t === '') return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); // "1.250" = mil duzentos e cinquenta
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

export function formatarValorBR(n) {
  const [inteiro, centavos] = n.toFixed(2).split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+$)/g, '.')},${centavos}`;
}

export function slugNome(nome) {
  return String(nome ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Soma os valores numéricos do plano (nulos e valores fora do padrão são ignorados); arredonda em centavos.
export function totalPlano(linhas) {
  let centavos = 0;
  for (const l of linhas ?? []) {
    if (typeof l?.valor === 'number' && Number.isFinite(l.valor)) centavos += Math.round(l.valor * 100);
  }
  return centavos / 100;
}
