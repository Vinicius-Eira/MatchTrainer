import { useMemo } from "react";
import {
  calcularSimetriaBilateral,
  LABELS_DOBRAS,
  parseNumeroBr,
} from "../../../../../../../../domain/avaliacao-fisica/calculations";

const BADGE_METODO: Record<string, { label: string; cor: string }> = {
  bioimpedancia: { label: "BIO", cor: "#FF6B00" },
  adipometria: { label: "ADIPO", cor: "#38BDF8" },
  perimetria: { label: "PERIM", cor: "#A855F7" },
  completa: { label: "COMPLETA", cor: "#00E676" },
};

export function getTagAvaliacao(av: any) {
  const tipo = String(av?.tipo_avaliacao || "bioimpedancia").toLowerCase();
  const origem = String(av?.origem_leitura || "manual").toLowerCase();
  const base = BADGE_METODO[tipo] || BADGE_METODO.bioimpedancia;
  if (origem.startsWith("ia")) return { label: `${base.label} IA`, cor: "#00E676" };
  if (origem === "csv") return { label: `${base.label} CSV`, cor: "#FFD700" };
  return base;
}

export function useCorpoAluno({ bioAtual, metadataAtual, dobrasAtuais, perimetriaAtual }: any) {
  const temTmb = useMemo(() => parseNumeroBr(bioAtual?.taxa_metabolica_basal) !== null, [bioAtual]);

  const listaDobras = useMemo(
    () =>
      (Object.keys(LABELS_DOBRAS) as Array<keyof typeof LABELS_DOBRAS>)
        .map((campo) => ({
          key: campo,
          lbl: LABELS_DOBRAS[campo],
          val: parseNumeroBr((dobrasAtuais as any)?.[campo]),
        }))
        .filter((item) => item.val !== null),
    [dobrasAtuais]
  );

  const listaPerimetria = useMemo(
    () =>
      [
        { lbl: "Pescoço", val: perimetriaAtual?.pescoco },
        { lbl: "Ombros", val: perimetriaAtual?.ombros },
        { lbl: "Tórax", val: perimetriaAtual?.torax },
        { lbl: "Cintura", val: perimetriaAtual?.cintura },
        { lbl: "Abdômen", val: perimetriaAtual?.abdomen },
        { lbl: "Quadril", val: perimetriaAtual?.quadril },
        { lbl: "Braço Dir. (Rel.)", val: perimetriaAtual?.braco_dir_relaxado },
        { lbl: "Braço Esq. (Rel.)", val: perimetriaAtual?.braco_esq_relaxado },
        { lbl: "Braço Dir. (Contr.)", val: perimetriaAtual?.braco_dir_contraido },
        { lbl: "Braço Esq. (Contr.)", val: perimetriaAtual?.braco_esq_contraido },
        { lbl: "Antebraço Dir.", val: perimetriaAtual?.antebraco_dir },
        { lbl: "Antebraço Esq.", val: perimetriaAtual?.antebraco_esq },
        { lbl: "Coxa Dir.", val: perimetriaAtual?.coxa_dir },
        { lbl: "Coxa Esq.", val: perimetriaAtual?.coxa_esq },
        { lbl: "Panturrilha Dir.", val: perimetriaAtual?.panturrilha_dir },
        { lbl: "Panturrilha Esq.", val: perimetriaAtual?.panturrilha_esq },
      ].filter((item) => parseNumeroBr(item.val) !== null),
    [perimetriaAtual]
  );

  const simetriaBracosPerim = useMemo(
    () => calcularSimetriaBilateral(perimetriaAtual?.braco_esq_relaxado, perimetriaAtual?.braco_dir_relaxado),
    [perimetriaAtual?.braco_esq_relaxado, perimetriaAtual?.braco_dir_relaxado]
  );

  const simetriaCoxasPerim = useMemo(
    () => calcularSimetriaBilateral(perimetriaAtual?.coxa_esq, perimetriaAtual?.coxa_dir),
    [perimetriaAtual?.coxa_esq, perimetriaAtual?.coxa_dir]
  );

  const subtituloAvaliacao = useMemo(() => {
    if (!bioAtual) return "";
    const partes: string[] = [];
    if (metadataAtual?.fabricante) partes.push(metadataAtual.fabricante);
    if (metadataAtual?.protocolo_adipometria) {
      partes.push(
        metadataAtual.protocolo_adipometria === "pollock_7" ? "Pollock 7 Dobras + Siri" : "Pollock 3 Dobras + Siri"
      );
    } else {
      partes.push(getTagAvaliacao(bioAtual).label);
    }
    if (metadataAtual?.objetivo_avaliacao) partes.push(`Meta: ${metadataAtual.objetivo_avaliacao}`);
    return partes.join(" • ");
  }, [bioAtual, metadataAtual]);

  return {
    temTmb,
    temDobras: listaDobras.length > 0,
    temPerimetria: listaPerimetria.length > 0,
    listaDobras,
    listaPerimetria,
    simetriaBracosPerim,
    simetriaCoxasPerim,
    subtituloAvaliacao,
  };
}