// Chama cada rota e confere o formato pedido no arquivo de integração do Painel Primata.
const { BASE, TOKEN } = process.env;
let falhas = 0;
const ok = (cond, msg) => { console.log(`${cond ? "OK   " : "FALHA"} ${msg}`); if (!cond) falhas++; };
const chamar = async (caminho, opcoes = {}) => {
  const r = await fetch(`${BASE}${caminho}`, {
    method: opcoes.metodo ?? "GET",
    headers: { ...(opcoes.semToken ? {} : { Authorization: `Bearer ${opcoes.token ?? TOKEN}` }), "Content-Type": "application/json" },
    body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined,
  });
  const texto = await r.text();
  let corpo = null; try { corpo = JSON.parse(texto); } catch {}
  return { status: r.status, corpo, tipo: r.headers.get("content-type") ?? "", texto };
};
const inteiro = (v) => Number.isInteger(v) && v >= 0;
const iso = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(v);
const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

// Segurança
let r = await chamar("/painel/resumo?dias=30", { semToken: true });
ok(r.status === 401 && r.texto === "", "sem token -> 401 sem mensagem");
r = await chamar("/painel/resumo?dias=30", { token: "errado" });
ok(r.status === 401, "token errado -> 401");

// O jogo abre (jogador novo e um antigo)
r = await chamar("/jogo/abertura", { metodo: "POST", semToken: true, corpo: { id: "novo-jogador-123456789", apelido: "Cavaleiro Novo", versao: "0.2.4" } });
ok(r.status === 200 && r.corpo?.ok === true && r.corpo.banido === false, "jogo: abertura de jogador novo");
r = await chamar("/jogo/abertura", { metodo: "POST", semToken: true, corpo: { id: "novo-jogador-123456789" } });
ok(r.status === 200, "jogo: segunda abertura no mesmo dia (não repete a linha)");
r = await chamar("/jogo/abertura", { metodo: "POST", semToken: true, corpo: { id: "x" } });
ok(r.status === 400, "jogo: id inválido -> 400");

// /resumo
for (const dias of [1, 7, 30, 90]) {
  r = await chamar(`/painel/resumo?dias=${dias}`);
  const c = r.corpo ?? {};
  const campos = ["instalados","instaladosAntes","novos","saidas","receita","receitaAntes","pagamentosAprovados","pendentes","falhos","estornados","ativosDia","ativosSemana","ativosMes"];
  ok(r.status === 200 && r.tipo.includes("application/json") && campos.every((k) => inteiro(c[k])), `/resumo?dias=${dias} -> ${JSON.stringify(c)}`);
}
r = await chamar("/painel/resumo?dias=30");
ok(r.corpo.ativosDia === 4 && r.corpo.ativosSemana === 4 && r.corpo.ativosMes === 5, "ativos hoje=4, semana=4, mês=5 (dados de teste)");
ok(r.corpo.instalados === 5, "instalados hoje = 5 (quem abriu nos últimos 30 dias)");
r = await chamar("/painel/resumo?dias=5");
ok(r.status === 400, "dias=5 -> 400");

// /serie
for (const dias of [1, 7, 30, 90]) {
  r = await chamar(`/painel/serie?dias=${dias}`);
  const l = r.corpo ?? [];
  const formatoOk = Array.isArray(l) && l.length === dias && l.every((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.dia) && ["novos","saidas","instalados","ativos","receita"].every((k) => inteiro(p[k])));
  const ordemOk = l.every((p, i) => i === 0 || p.dia > l[i - 1].dia) && l.at(-1)?.dia === hoje;
  ok(r.status === 200 && formatoOk && ordemOk, `/serie?dias=${dias} -> ${l.length} itens, último = ${l.at(-1)?.dia}`);
}
r = await chamar("/painel/serie?dias=7");
console.log("      ", JSON.stringify(r.corpo));

// /pagamentos
r = await chamar("/painel/pagamentos?dias=30&limite=5");
ok(r.status === 200 && Array.isArray(r.corpo) && r.corpo.length === 0, "/pagamentos -> [] (o jogo não vende nada)");

// /localizacoes
r = await chamar("/painel/localizacoes?dias=30");
ok(r.status === 200 && Array.isArray(r.corpo) && r.corpo.length >= 1 && r.corpo.every((p) => typeof p.lat === "number" && typeof p.lng === "number" && Math.round(p.lat * 100) / 100 === p.lat && !("id" in p) && !("nome" in p)), `/localizacoes?dias=30 -> ${JSON.stringify(r.corpo)}`);

// /usuarios
r = await chamar("/painel/usuarios?limite=5");
const camposU = (u) => typeof u.id === "string" && typeof u.nome === "string" && iso(u.criadoEm) && (u.saiuEm === null || iso(u.saiuEm)) && (u.ultimoAcesso === null || iso(u.ultimoAcesso)) && ["ativo","banido","suspenso","saiu"].includes(u.status) && typeof u.pago === "boolean" && u.doado === false && "motivoStatus" in u;
ok(r.status === 200 && inteiro(r.corpo.total) && r.corpo.total === 6 && r.corpo.lista.length === 5 && r.corpo.lista.every(camposU), `/usuarios?limite=5 -> total ${r.corpo?.total}, ${r.corpo?.lista?.length} na lista`);
r = await chamar("/painel/usuarios?busca=JOAO");
ok(r.corpo.total === 1 && r.corpo.lista[0].nome === "João Arqueiro", "busca sem acento/maiúscula acha 'João Arqueiro'");
r = await chamar("/painel/usuarios?status=saiu&ordem=saida");
ok(r.corpo.total === 1 && r.corpo.lista[0].status === "saiu" && iso(r.corpo.lista[0].saiuEm), `status=saiu -> ${r.corpo.lista.map((u) => u.nome)}`);
r = await chamar("/painel/usuarios?status=ativo");
ok(r.corpo.total === 5, "status=ativo -> 5");
r = await chamar("/painel/usuarios?status=suspenso");
ok(r.corpo.total === 0, "status=suspenso -> 0");

// /usuarios/{id}
r = await chamar("/painel/usuarios/teste-0000-0000-0001");
ok(r.status === 200 && camposU(r.corpo.usuario) && Array.isArray(r.corpo.pagamentos), "/usuarios/{id} -> ficha");
r = await chamar("/painel/usuarios/nao-existe");
ok(r.status === 404, "/usuarios/{id} inexistente -> 404");

// /acoes
const acao = (corpo) => chamar("/painel/acoes", { metodo: "POST", corpo });
r = await acao({ tipo: "banir", usuarioId: "teste-0000-0000-0002", motivo: "Trapaça no modo online" });
ok(r.status === 200 && r.corpo.alvo === "Ana Paladina" && r.corpo.alvoId === "teste-0000-0000-0002", "banir -> 200");
r = await chamar("/painel/usuarios/teste-0000-0000-0002");
ok(r.corpo.usuario.status === "banido" && r.corpo.usuario.motivoStatus === "Trapaça no modo online", "ficha mostra banido + motivo");
r = await chamar("/jogo/abertura", { metodo: "POST", semToken: true, corpo: { id: "teste-0000-0000-0002" } });
ok(r.corpo.banido === true && r.corpo.motivo === "Trapaça no modo online", "o jogo fica sabendo que está banido");
r = await acao({ tipo: "banir", usuarioId: "teste-0000-0000-0002", motivo: "de novo" });
ok(r.status === 400 && r.corpo.erro, `banir de novo -> 400 "${r.corpo?.erro}"`);
r = await acao({ tipo: "desbanir", usuarioId: "teste-0000-0000-0002", motivo: "Engano" });
ok(r.status === 200, "desbanir -> 200");
r = await chamar("/painel/usuarios/teste-0000-0000-0002");
ok(r.corpo.usuario.status === "ativo" && r.corpo.usuario.motivoStatus === null, "volta para ativo");
r = await acao({ tipo: "restaurar", usuarioId: "teste-0000-0000-0003", motivo: "Pediu para voltar" });
ok(r.status === 200, "restaurar conta que saiu -> 200");
r = await chamar("/painel/usuarios/teste-0000-0000-0003");
ok(r.corpo.usuario.status === "ativo", "conta restaurada fica ativa");
r = await acao({ tipo: "restaurar", usuarioId: "teste-0000-0000-0003", motivo: "de novo" });
ok(r.status === 400, `restaurar conta já ativa -> 400 "${r.corpo?.erro}"`);
r = await acao({ tipo: "estornar", pagamentoId: "pg_1", motivo: "Teste" });
ok(r.status === 400 && /pagamentos/.test(r.corpo.erro), `estornar -> 400 "${r.corpo?.erro}"`);
r = await acao({ tipo: "banir", usuarioId: "nao-existe", motivo: "x" });
ok(r.status === 400, "banir jogador inexistente -> 400");
r = await acao({ tipo: "banir", usuarioId: "teste-0000-0000-0001", motivo: "" });
ok(r.status === 400, "ação sem motivo -> 400");
r = await acao({ tipo: "doar", usuarioId: "teste-0000-0000-0001", motivo: "x" });
ok(r.status === 400, "ação não suportada -> 400");

console.log(falhas ? `\n${falhas} FALHA(S)` : "\nTudo certo: todas as rotas responderam no formato pedido.");
process.exit(falhas ? 1 : 0);
