// Servidor do Primal TD (Cloudflare Worker + banco D1).
//
// Tem duas partes:
//   1. /jogo/abertura  -> o JOGO chama quando abre, para dizer "abri hoje".
//                         Responde se o jogador está banido.
//   2. /painel/...     -> a "API do Painel Primata". Só o painel chama, com o token secreto.
//
// O token fica na variável secreta PAINEL_PRIMATA_TOKEN (nunca no código).

const FUSO = "America/Sao_Paulo";
const DIAS_INSTALADO = 30; // "instalado" = abriu o jogo nos últimos 30 dias (contando hoje)
const DIAS_VALIDOS = new Set([1, 7, 30, 90]);

// ---------------------------------------------------------------- utilidades

function json(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const erro = (mensagem, status = 400) => json({ erro: mensagem }, status);

class ErroDeUso extends Error {}

/** Dia (AAAA-MM-DD) no fuso de São Paulo. */
function diaSP(data = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit" }).format(data);
}

function somarDias(dia, n) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function diferencaDias(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

/** Minúsculas e sem acento, para buscar "joao" e achar "João". */
function normalizar(texto) {
  return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function lerDias(url) {
  const n = Number(url.searchParams.get("dias") ?? 30);
  if (!DIAS_VALIDOS.has(n)) throw new ErroDeUso("dias deve ser 1, 7, 30 ou 90");
  return n;
}

function lerLimite(url, padrao, maximo) {
  const bruto = url.searchParams.get("limite");
  if (bruto === null || bruto === "") return padrao;
  const n = Math.floor(Number(bruto));
  if (!Number.isFinite(n) || n < 1) throw new ErroDeUso("limite inválido");
  return Math.min(n, maximo);
}

// ------------------------------------------------- limite de requisições

// Limite por endereço de internet. Usa o "Rate Limiting" da Cloudflare quando configurado
// (wrangler.jsonc) e, se não estiver, uma contagem simples na memória.
const contagens = new Map();

async function dentroDoLimite(env, nomeBinding, chave, limite) {
  const binding = env[nomeBinding];
  if (binding && typeof binding.limit === "function") {
    const { success } = await binding.limit({ key: chave });
    return success;
  }
  const agora = Date.now();
  const k = `${nomeBinding}:${chave}`;
  const item = contagens.get(k);
  if (!item || agora - item.inicio > 60_000) {
    contagens.set(k, { inicio: agora, n: 1 });
    if (contagens.size > 5000) contagens.clear();
    return true;
  }
  item.n += 1;
  return item.n <= limite;
}

// ------------------------------------------------------------ segurança

async function tokenConfere(recebido, esperado) {
  if (!esperado || !recebido) return false;
  // Compara os "resumos" (hash) dos dois, em tempo constante, para não vazar nada pelo tempo de resposta.
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(recebido)),
    crypto.subtle.digest("SHA-256", enc.encode(esperado)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

// ---------------------------------------------------- formato de usuário

function referenciaDia(j) {
  // Última vez que o jogador "esteve" no jogo: última abertura ou restauração pelo painel.
  return j.restaurado_dia && j.restaurado_dia > j.ultimo_dia ? j.restaurado_dia : j.ultimo_dia;
}

function paraUsuario(j, hoje) {
  const ref = referenciaDia(j);
  const saiu = j.status !== "banido" && diferencaDias(ref, hoje) >= DIAS_INSTALADO;
  return {
    id: j.id,
    nome: j.apelido || `Jogador ${j.id.slice(0, 6)}`,
    email: "", // o jogo não tem e-mail
    criadoEm: j.criado_em,
    saiuEm: saiu ? `${somarDias(ref, DIAS_INSTALADO)}T00:00:00-03:00` : null,
    ultimoAcesso: j.ultimo_acesso,
    status: j.status === "banido" ? "banido" : saiu ? "saiu" : "ativo",
    pago: false, // o jogo não vende nada
    doado: false,
    motivoStatus: j.status === "banido" ? j.motivo_status ?? null : null,
  };
}

// ----------------------------------------------------- contas por dia

/**
 * Calcula, para cada dia de [inicio, fim], quantos estavam "instalados"
 * (abriram nos 30 dias até aquele dia), quantos saíram e quantos abriram.
 */
async function contarDias(env, inicio, fim) {
  const desde = somarDias(inicio, -DIAS_INSTALADO); // precisa do dia anterior ao início e da janela de 30 dias
  const { results } = await env.DB.prepare("SELECT usuario_id, dia FROM aberturas WHERE dia >= ?1 AND dia <= ?2")
    .bind(desde, fim)
    .all();

  const total = diferencaDias(desde, fim) + 1; // índice 0 = desde
  const instalados = new Array(total).fill(0);
  const ativos = new Array(total).fill(0);
  const saidas = new Array(total).fill(0);

  const porUsuario = new Map();
  for (const r of results) {
    const i = diferencaDias(desde, r.dia);
    ativos[i] += 1;
    if (!porUsuario.has(r.usuario_id)) porUsuario.set(r.usuario_id, []);
    porUsuario.get(r.usuario_id).push(i);
  }
  for (const indices of porUsuario.values()) {
    const coberto = new Uint8Array(total);
    for (const i of indices) for (let k = i; k < Math.min(total, i + DIAS_INSTALADO); k++) coberto[k] = 1;
    for (let k = 0; k < total; k++) {
      if (coberto[k]) instalados[k] += 1;
      if (k > 0 && coberto[k - 1] && !coberto[k]) saidas[k] += 1;
    }
  }

  const { results: novosRows } = await env.DB.prepare(
    "SELECT primeiro_dia AS dia, COUNT(*) AS n FROM jogadores WHERE primeiro_dia >= ?1 AND primeiro_dia <= ?2 GROUP BY primeiro_dia",
  )
    .bind(desde, fim)
    .all();
  const novos = new Array(total).fill(0);
  for (const r of novosRows) novos[diferencaDias(desde, r.dia)] = r.n;

  const indice = (dia) => diferencaDias(desde, dia);
  return { indice, instalados, ativos, saidas, novos };
}

async function distintosDesde(env, desde, ate) {
  const r = await env.DB.prepare("SELECT COUNT(DISTINCT usuario_id) AS n FROM aberturas WHERE dia >= ?1 AND dia <= ?2")
    .bind(desde, ate)
    .first();
  return r?.n ?? 0;
}

// ------------------------------------------------------- rotas do painel

async function rotaResumo(env, url) {
  const dias = lerDias(url);
  const hoje = diaSP();
  const inicio = somarDias(hoje, -(dias - 1));
  const c = await contarDias(env, inicio, hoje);
  let novos = 0, saidas = 0;
  for (let i = c.indice(inicio); i <= c.indice(hoje); i++) {
    novos += c.novos[i];
    saidas += c.saidas[i];
  }
  const [ativosDia, ativosSemana, ativosMes] = await Promise.all([
    distintosDesde(env, hoje, hoje),
    distintosDesde(env, somarDias(hoje, -6), hoje),
    distintosDesde(env, somarDias(hoje, -29), hoje),
  ]);
  return json({
    instalados: c.instalados[c.indice(hoje)],
    instaladosAntes: c.instalados[c.indice(inicio) - 1],
    novos,
    saidas,
    receita: 0,
    receitaAntes: 0,
    pagamentosAprovados: 0,
    pendentes: 0,
    falhos: 0,
    estornados: 0,
    ativosDia,
    ativosSemana,
    ativosMes,
  });
}

async function rotaSerie(env, url) {
  const dias = lerDias(url);
  const hoje = diaSP();
  const inicio = somarDias(hoje, -(dias - 1));
  const c = await contarDias(env, inicio, hoje);
  const lista = [];
  for (let n = 0; n < dias; n++) {
    const dia = somarDias(inicio, n);
    const i = c.indice(dia);
    lista.push({ dia, novos: c.novos[i], saidas: c.saidas[i], instalados: c.instalados[i], ativos: c.ativos[i], receita: 0 });
  }
  return json(lista);
}

async function rotaPagamentos(env, url) {
  lerDias(url);
  lerLimite(url, 50, 100);
  return json([]); // o Primal TD não vende nada
}

async function rotaLocalizacoes(env, url) {
  const dias = lerDias(url);
  const hoje = diaSP();
  const inicio = somarDias(hoje, -(dias - 1));
  // Um ponto por pessoa: o lugar da abertura mais recente dela no período. Sem nome nem id.
  const { results } = await env.DB.prepare(
    `SELECT a.lat, a.lng, a.cidade, a.pais
       FROM aberturas a
       JOIN (SELECT usuario_id, MAX(dia) AS dia FROM aberturas WHERE dia >= ?1 AND dia <= ?2 GROUP BY usuario_id) u
         ON u.usuario_id = a.usuario_id AND u.dia = a.dia
      WHERE a.lat IS NOT NULL AND a.lng IS NOT NULL
      LIMIT 2000`,
  )
    .bind(inicio, hoje)
    .all();
  return json(
    results.map((r) => ({
      lat: Math.round(r.lat * 100) / 100,
      lng: Math.round(r.lng * 100) / 100,
      ...(r.cidade ? { cidade: r.cidade } : {}),
      ...(r.pais ? { pais: r.pais } : {}),
    })),
  );
}

async function rotaUsuarios(env, url) {
  const hoje = diaSP();
  const limiteSaiu = somarDias(hoje, -(DIAS_INSTALADO - 1)); // quem não abre desde antes disso "saiu"
  const status = url.searchParams.get("status") || "todos";
  const ordem = url.searchParams.get("ordem") || "chegada";
  const busca = normalizar(url.searchParams.get("busca") ?? "").trim();
  const limite = lerLimite(url, 50, 100);
  if (!["todos", "ativo", "banido", "suspenso", "saiu"].includes(status)) throw new ErroDeUso("status inválido");
  if (!["chegada", "saida"].includes(ordem)) throw new ErroDeUso("ordem inválida");

  const ref = "MAX(ultimo_dia, COALESCE(restaurado_dia, ''))";
  const condicoes = [];
  const valores = [];
  if (status === "banido") condicoes.push("status = 'banido'");
  if (status === "suspenso") condicoes.push("0"); // o jogo não usa "suspenso"
  if (status === "ativo") { condicoes.push(`status <> 'banido' AND ${ref} >= ?`); valores.push(limiteSaiu); }
  if (status === "saiu") { condicoes.push(`status <> 'banido' AND ${ref} < ?`); valores.push(limiteSaiu); }
  if (busca) {
    condicoes.push("busca LIKE ? ESCAPE '\\'");
    valores.push(`%${busca.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  }
  const where = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  const ordenar =
    ordem === "saida"
      ? `ORDER BY (status <> 'banido' AND ${ref} < '${limiteSaiu}') DESC, ${ref} DESC, criado_em DESC`
      : "ORDER BY criado_em DESC";

  const totalRow = await env.DB.prepare(`SELECT COUNT(*) AS n FROM jogadores ${where}`).bind(...valores).first();
  const { results } = await env.DB.prepare(`SELECT * FROM jogadores ${where} ${ordenar} LIMIT ?`)
    .bind(...valores, limite)
    .all();
  return json({ total: totalRow?.n ?? 0, lista: results.map((j) => paraUsuario(j, hoje)) });
}

async function buscarJogador(env, id) {
  return env.DB.prepare("SELECT * FROM jogadores WHERE id = ?1").bind(id).first();
}

async function rotaUsuario(env, id) {
  const j = await buscarJogador(env, id);
  if (!j) return erro("Usuário não encontrado", 404);
  return json({ usuario: paraUsuario(j, diaSP()), pagamentos: [] });
}

async function rotaAcoes(env, request) {
  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return erro("Corpo da requisição não é um JSON válido");
  }
  const tipo = typeof corpo?.tipo === "string" ? corpo.tipo : "";
  const motivo = typeof corpo?.motivo === "string" ? corpo.motivo.trim().slice(0, 500) : "";
  const alvoId = String(corpo?.usuarioId ?? corpo?.pagamentoId ?? "").slice(0, 100) || null;
  const agora = new Date().toISOString();

  const registrar = (resultado, alvo = null) =>
    env.DB.prepare("INSERT INTO acoes_log (data, tipo, alvo_id, alvo, motivo, resultado) VALUES (?1, ?2, ?3, ?4, ?5, ?6)")
      .bind(agora, tipo || "(sem tipo)", alvoId, alvo, motivo || null, resultado)
      .run();
  const recusar = async (mensagem) => {
    await registrar(`recusada: ${mensagem}`);
    return erro(mensagem);
  };

  if (!["banir", "desbanir", "restaurar", "estornar"].includes(tipo)) return recusar("Ação não suportada pelo Primal TD");
  if (!motivo) return recusar("Escreva o motivo da ação");

  if (tipo === "estornar") {
    if (!corpo.pagamentoId) return recusar("Falta o pagamentoId");
    return recusar("O Primal TD não tem pagamentos: não há o que estornar");
  }

  if (typeof corpo.usuarioId !== "string" || !corpo.usuarioId) return recusar("Falta o usuarioId");
  const j = await buscarJogador(env, corpo.usuarioId);
  if (!j) return recusar("Este jogador não existe");
  const hoje = diaSP();
  const u = paraUsuario(j, hoje);

  if (tipo === "banir") {
    if (j.status === "banido") return recusar("Este jogador já está banido");
    await env.DB.prepare("UPDATE jogadores SET status = 'banido', motivo_status = ?2 WHERE id = ?1").bind(j.id, motivo).run();
  } else if (tipo === "desbanir") {
    if (j.status !== "banido") return recusar("Este jogador não está banido");
    await env.DB.prepare("UPDATE jogadores SET status = 'ativo', motivo_status = NULL WHERE id = ?1").bind(j.id).run();
  } else if (tipo === "restaurar") {
    if (u.status === "ativo") return recusar("A conta já está ativa: não há o que restaurar");
    await env.DB.prepare("UPDATE jogadores SET status = 'ativo', motivo_status = NULL, restaurado_dia = ?2 WHERE id = ?1")
      .bind(j.id, hoje)
      .run();
  }
  await registrar("feita", u.nome);
  return json({ alvo: u.nome, alvoId: j.id });
}

// ----------------------------------------------------------- rota do jogo

const ID_VALIDO = /^[A-Za-z0-9-]{16,64}$/;

async function rotaAbertura(env, request) {
  let corpo;
  try {
    corpo = await request.json();
  } catch {
    return erro("JSON inválido");
  }
  const id = typeof corpo?.id === "string" ? corpo.id : "";
  if (!ID_VALIDO.test(id)) return erro("id inválido");
  const apelido =
    typeof corpo.apelido === "string" ? corpo.apelido.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 32) || null : null;
  const versao = typeof corpo.versao === "string" ? corpo.versao.slice(0, 20) : null;

  const agora = new Date();
  const iso = agora.toISOString();
  const dia = diaSP(agora);

  // Localização aproximada pelo endereço de internet (a Cloudflare informa). Nada de GPS.
  const cf = request.cf ?? {};
  const lat = Number.isFinite(Number(cf.latitude)) && cf.latitude !== undefined ? Math.round(Number(cf.latitude) * 100) / 100 : null;
  const lng = Number.isFinite(Number(cf.longitude)) && cf.longitude !== undefined ? Math.round(Number(cf.longitude) * 100) / 100 : null;
  const cidade = typeof cf.city === "string" ? cf.city.slice(0, 80) : null;
  const pais = typeof cf.country === "string" ? cf.country.slice(0, 2) : null;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO jogadores (id, apelido, busca, criado_em, primeiro_dia, ultimo_acesso, ultimo_dia, versao)
       VALUES (?1, ?2, ?3, ?4, ?5, ?4, ?5, ?6)
       ON CONFLICT(id) DO UPDATE SET
         apelido = COALESCE(excluded.apelido, jogadores.apelido),
         busca = CASE WHEN excluded.apelido IS NULL THEN jogadores.busca ELSE excluded.busca END,
         ultimo_acesso = excluded.ultimo_acesso,
         ultimo_dia = excluded.ultimo_dia,
         versao = COALESCE(excluded.versao, jogadores.versao)`,
    ).bind(id, apelido, normalizar(`${apelido ?? ""} ${id}`), iso, dia, versao),
    env.DB.prepare(
      `INSERT INTO aberturas (usuario_id, dia, lat, lng, cidade, pais) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(usuario_id, dia) DO UPDATE SET lat = excluded.lat, lng = excluded.lng, cidade = excluded.cidade, pais = excluded.pais`,
    ).bind(id, dia, lat, lng, cidade, pais),
  ]);

  const j = await env.DB.prepare("SELECT status, motivo_status FROM jogadores WHERE id = ?1").bind(id).first();
  const banido = j?.status === "banido";
  return json({ ok: true, banido, motivo: banido ? j.motivo_status ?? null : null });
}

// ------------------------------------------------------------ roteador

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const caminho = url.pathname.replace(/\/+$/, "") || "/";
    const ip = request.headers.get("CF-Connecting-IP") || "local";

    try {
      // Parte 1: o jogo
      if (caminho === "/jogo/abertura") {
        if (request.method !== "POST") return erro("Use POST", 405);
        if (!(await dentroDoLimite(env, "LIMITE_JOGO", ip, 20))) return erro("Muitas requisições", 429);
        return await rotaAbertura(env, request);
      }

      // Parte 2: a API do Painel Primata
      if (caminho === "/painel" || caminho.startsWith("/painel/")) {
        const cabecalho = request.headers.get("Authorization") || "";
        const recebido = cabecalho.startsWith("Bearer ") ? cabecalho.slice(7).trim() : "";
        if (!(await tokenConfere(recebido, env.PAINEL_PRIMATA_TOKEN))) return new Response(null, { status: 401 });
        if (!(await dentroDoLimite(env, "LIMITE_PAINEL", ip, 60))) return erro("Muitas requisições", 429);

        const rota = caminho.slice("/painel".length) || "/";
        if (request.method === "GET") {
          if (rota === "/resumo") return await rotaResumo(env, url);
          if (rota === "/serie") return await rotaSerie(env, url);
          if (rota === "/pagamentos") return await rotaPagamentos(env, url);
          if (rota === "/localizacoes") return await rotaLocalizacoes(env, url);
          if (rota === "/usuarios") return await rotaUsuarios(env, url);
          if (rota.startsWith("/usuarios/")) return await rotaUsuario(env, decodeURIComponent(rota.slice("/usuarios/".length)));
        }
        if (request.method === "POST" && rota === "/acoes") return await rotaAcoes(env, request);
        return erro("Rota não encontrada", 404);
      }

      return erro("Rota não encontrada", 404);
    } catch (e) {
      if (e instanceof ErroDeUso) return erro(e.message, 400);
      console.error(e);
      return erro("Erro inesperado no servidor do Primal TD", 500);
    }
  },
};
