import { ehExercicioComposto, grupoCanonico } from "./grupos-musculares";
import { normalizarTextoChave } from "./volume-engine";

export interface ExercicioCatalogoBase {
  id: string;
  nome: string;
  grupo: string;
  equipamento: string | null;
}

export interface AlvoSubstituicao {
  nome: string;
  grupo: string | null;
  globalId: string | null;
  equipamento: string | null;
}

export function sugerirSubstitutos<T extends ExercicioCatalogoBase>(
  alvo: AlvoSubstituicao,
  catalogo: T[],
  feitosAntes: { ids: Set<string>; nomes: Set<string> },
  excluirIds: Set<string> = new Set(),
  limite = 3
): T[] {
  const nomeAlvo = normalizarTextoChave(alvo.nome);
  const registroAlvo =
    catalogo.find((item) => alvo.globalId && item.id === alvo.globalId) ||
    catalogo.find((item) => normalizarTextoChave(item.nome) === nomeAlvo) ||
    null;
  const grupoAlvo = grupoCanonico(registroAlvo?.grupo ?? alvo.grupo, alvo.nome);
  if (!grupoAlvo) return [];
  const equipamentoAlvo = (registroAlvo?.equipamento ?? alvo.equipamento ?? "").toLowerCase();
  const compostoAlvo = ehExercicioComposto(alvo.nome);

  const candidatos = catalogo
    .filter((item) => item.id !== registroAlvo?.id && !excluirIds.has(item.id))
    .filter((item) => normalizarTextoChave(item.nome) !== nomeAlvo)
    .filter((item) => grupoCanonico(item.grupo, item.nome) === grupoAlvo)
    .map((item) => {
      const jaFez = feitosAntes.ids.has(item.id) || feitosAntes.nomes.has(normalizarTextoChave(item.nome));
      const outroEquipamento = (item.equipamento ?? "").toLowerCase() !== equipamentoAlvo;
      const mesmaMecanica = ehExercicioComposto(item.nome) === compostoAlvo;
      const pontos = (jaFez ? 4 : 0) + (outroEquipamento ? 2 : 0) + (mesmaMecanica ? 1 : 0);
      return { item, pontos, outroEquipamento };
    })
    .sort((a, b) => b.pontos - a.pontos || a.item.nome.localeCompare(b.item.nome, "pt-BR"));

  const escolhidos: T[] = [];
  const equipamentosUsados = new Set<string>();
  candidatos.forEach(({ item }) => {
    if (escolhidos.length >= limite) return;
    const equipamento = (item.equipamento ?? "").toLowerCase();
    if (equipamentosUsados.has(equipamento) && candidatos.length > limite * 2) return;
    escolhidos.push(item);
    equipamentosUsados.add(equipamento);
  });
  if (escolhidos.length < limite) {
    candidatos.forEach(({ item }) => {
      if (escolhidos.length < limite && !escolhidos.includes(item)) escolhidos.push(item);
    });
  }
  return escolhidos;
}
