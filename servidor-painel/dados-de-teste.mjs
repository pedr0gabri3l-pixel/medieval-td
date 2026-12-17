// Gera jogadores e aberturas inventados (só para o teste local).
const dia = (n) => {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const linhas = [];
const jogadores = [
  // id, apelido, dias atrás em que abriu
  ["teste-0000-0000-0001", "João Arqueiro", [0, 1, 2, 5, 10, 40]],
  ["teste-0000-0000-0002", "Ana Paladina", [0, 3, 6]],
  ["teste-0000-0000-0003", "Goblin Veloz", [35, 45, 50]], // saiu (sem abrir há mais de 30 dias)
  ["teste-0000-0000-0004", null, [8, 20]],
  ["teste-0000-0000-0005", "Mago_Gelo", [0]],
];
const lugares = [[-22.51, -44.0, "Pinheiral"], [-23.55, -46.63, "São Paulo"], [-22.52, -44.1, "Volta Redonda"]];
jogadores.forEach(([id, apelido, dias], k) => {
  const primeiro = dia(Math.max(...dias)), ultimo = dia(Math.min(...dias));
  const busca = `${apelido ?? ""} ${id}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const q = (s) => (s === null ? "NULL" : `'${String(s).replace(/'/g, "''")}'`);
  linhas.push(`INSERT INTO jogadores (id, apelido, busca, criado_em, primeiro_dia, ultimo_acesso, ultimo_dia) VALUES (${q(id)}, ${q(apelido)}, ${q(busca)}, '${primeiro}T15:00:00Z', '${primeiro}', '${ultimo}T15:00:00Z', '${ultimo}');`);
  for (const n of dias) {
    const [lat, lng, cidade] = lugares[k % lugares.length];
    linhas.push(`INSERT INTO aberturas (usuario_id, dia, lat, lng, cidade, pais) VALUES (${q(id)}, '${dia(n)}', ${lat}, ${lng}, ${q(cidade)}, 'BR');`);
  }
});
console.log(linhas.join("\n"));
