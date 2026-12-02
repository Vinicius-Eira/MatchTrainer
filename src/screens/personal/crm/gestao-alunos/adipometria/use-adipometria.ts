import { useMemo, useState } from "react";
import {
  calcularAdipometria,
  calcularIdadeNaData,
  calcularIMC,
  calcularRCQ,
  calcularSimetriaBilateral,
  DOBRAS_POR_PROTOCOLO,
  normalizarSexoBiologico,
  parseNumeroBr,
} from "../../../../../domain/avaliacao-fisica/calculations";
import {
  DobrasCutaneas,
  MetadataAvaliacao,
  Perimetria,
  ProtocoloAdipometria,
  SexoBiologico,
  TipoAvaliacao,
} from "../../../../../domain/avaliacao-fisica/types";
import { supabase } from "../../../../../services/supabase";

export const OBJETIVOS_AVALIACAO = [
  "Emagrecimento",
  "Hipertrofia",
  "Definição",
  "Recomposição",
  "Performance",
  "Saúde",
];

function hojeBR(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function formatarDataMask(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

function brParaIso(dataBr: string): string | null {
  const m = dataBr.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = Number(m[3]);
  const dt = new Date(ano, mes - 1, dia);
  if (ano < 2015 || ano > 2035 || dt.getDate() !== dia || dt.getMonth() !== mes - 1 || dt.getFullYear() !== ano) {
    return null;
  }
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function useAdipometria(route: any, navigation: any) {
  const { conexaoId, aluno } = route?.params || {};

  const sexoInicial: SexoBiologico = normalizarSexoBiologico(aluno?.genero) || "masculino";
  const idadeInicial = calcularIdadeNaData(aluno?.data_nascimento);

  const [loading, setLoading] = useState(false);
  const [perimetriaAberta, setPerimetriaAberta] = useState(false);

  const [feedback, setFeedback] = useState<{
    visivel: boolean;
    tipo: "error" | "warning";
    titulo: string;
    mensagem: string;
  }>({ visivel: false, tipo: "warning", titulo: "", mensagem: "" });

  const [modalSucesso, setModalSucesso] = useState<{
    visivel: boolean;
    tipoLabel: string;
    peso: string;
    gordura: string;
    massaMagra: string;
  }>({ visivel: false, tipoLabel: "", peso: "--", gordura: "--", massaMagra: "--" });

  const [dataAvaliacao, setDataAvaliacao] = useState(hojeBR());
  const [protocolo, setProtocolo] = useState<ProtocoloAdipometria>("pollock_7");
  const [sexo, setSexo] = useState<SexoBiologico>(sexoInicial);
  const [idade, setIdade] = useState(idadeInicial ? String(idadeInicial) : "");
  const [peso, setPeso] = useState(aluno?.peso ? String(aluno.peso).replace(".", ",") : "");
  const [alturaCm, setAlturaCm] = useState(aluno?.altura ? String(aluno.altura).replace(".", ",") : "");
  const [metaGorduraPct, setMetaGorduraPct] = useState("");
  const [objetivo, setObjetivo] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [peitoral, setPeitoral] = useState("");
  const [axilarMedia, setAxilarMedia] = useState("");
  const [triceps, setTriceps] = useState("");
  const [subescapular, setSubescapular] = useState("");
  const [abdominal, setAbdominal] = useState("");
  const [suprailiaca, setSuprailiaca] = useState("");
  const [coxa, setCoxa] = useState("");

  const [pescoco, setPescoco] = useState("");
  const [ombros, setOmbros] = useState("");
  const [torax, setTorax] = useState("");
  const [bracoDirRelaxado, setBracoDirRelaxado] = useState("");
  const [bracoEsqRelaxado, setBracoEsqRelaxado] = useState("");
  const [bracoDirContraido, setBracoDirContraido] = useState("");
  const [bracoEsqContraido, setBracoEsqContraido] = useState("");
  const [antebracoDir, setAntebracoDir] = useState("");
  const [antebracoEsq, setAntebracoEsq] = useState("");
  const [cintura, setCintura] = useState("");
  const [abdomen, setAbdomen] = useState("");
  const [quadril, setQuadril] = useState("");
  const [coxaDir, setCoxaDir] = useState("");
  const [coxaEsq, setCoxaEsq] = useState("");
  const [panturrilhaDir, setPanturrilhaDir] = useState("");
  const [panturrilhaEsq, setPanturrilhaEsq] = useState("");

  const dobrasObrigatorias = DOBRAS_POR_PROTOCOLO[protocolo][sexo];

  const dobrasObj: DobrasCutaneas = useMemo(
    () => ({
      peitoral: parseNumeroBr(peitoral),
      axilar_media: parseNumeroBr(axilarMedia),
      triceps: parseNumeroBr(triceps),
      subescapular: parseNumeroBr(subescapular),
      abdominal: parseNumeroBr(abdominal),
      suprailiaca: parseNumeroBr(suprailiaca),
      coxa: parseNumeroBr(coxa),
    }),
    [peitoral, axilarMedia, triceps, subescapular, abdominal, suprailiaca, coxa]
  );

  const perimetriaObj: Perimetria = useMemo(
    () => ({
      pescoco: parseNumeroBr(pescoco),
      ombros: parseNumeroBr(ombros),
      torax: parseNumeroBr(torax),
      braco_dir_relaxado: parseNumeroBr(bracoDirRelaxado),
      braco_esq_relaxado: parseNumeroBr(bracoEsqRelaxado),
      braco_dir_contraido: parseNumeroBr(bracoDirContraido),
      braco_esq_contraido: parseNumeroBr(bracoEsqContraido),
      antebraco_dir: parseNumeroBr(antebracoDir),
      antebraco_esq: parseNumeroBr(antebracoEsq),
      cintura: parseNumeroBr(cintura),
      abdomen: parseNumeroBr(abdomen),
      quadril: parseNumeroBr(quadril),
      coxa_dir: parseNumeroBr(coxaDir),
      coxa_esq: parseNumeroBr(coxaEsq),
      panturrilha_dir: parseNumeroBr(panturrilhaDir),
      panturrilha_esq: parseNumeroBr(panturrilhaEsq),
    }),
    [
      pescoco,
      ombros,
      torax,
      bracoDirRelaxado,
      bracoEsqRelaxado,
      bracoDirContraido,
      bracoEsqContraido,
      antebracoDir,
      antebracoEsq,
      cintura,
      abdomen,
      quadril,
      coxaDir,
      coxaEsq,
      panturrilhaDir,
      panturrilhaEsq,
    ]
  );

  const temAlgumaDobra = Object.values(dobrasObj).some((v) => v !== null);
  const temAlgumaPerimetria = Object.values(perimetriaObj).some((v) => v !== null);

  const resultadoAdipo = useMemo(() => {
    const pesoNum = parseNumeroBr(peso);
    const idadeNum = parseNumeroBr(idade);
    const metaNum = parseNumeroBr(metaGorduraPct);
    if (!temAlgumaDobra || pesoNum === null || idadeNum === null) return null;

    return calcularAdipometria({
      protocolo,
      sexo,
      idade: Math.round(idadeNum),
      pesoKg: pesoNum,
      dobras: dobrasObj,
      metaGorduraPct: metaNum,
    });
  }, [temAlgumaDobra, peso, idade, metaGorduraPct, protocolo, sexo, dobrasObj]);

  const resultadoImc = useMemo(() => calcularIMC(parseNumeroBr(peso), parseNumeroBr(alturaCm)), [peso, alturaCm]);

  const resultadoRcq = useMemo(
    () =>
      calcularRCQ({
        cinturaCm: perimetriaObj.cintura,
        quadrilCm: perimetriaObj.quadril,
        sexo,
      }),
    [perimetriaObj.cintura, perimetriaObj.quadril, sexo]
  );

  const simetriaBracos = useMemo(
    () => calcularSimetriaBilateral(perimetriaObj.braco_esq_relaxado, perimetriaObj.braco_dir_relaxado),
    [perimetriaObj.braco_esq_relaxado, perimetriaObj.braco_dir_relaxado]
  );

  const simetriaCoxas = useMemo(
    () => calcularSimetriaBilateral(perimetriaObj.coxa_esq, perimetriaObj.coxa_dir),
    [perimetriaObj.coxa_esq, perimetriaObj.coxa_dir]
  );

  const abrirErro = (tipo: "error" | "warning", titulo: string, mensagem: string) => {
    setFeedback({ visivel: true, tipo, titulo, mensagem });
  };

  const salvarAvaliacao = async () => {
    if (!conexaoId) {
      abrirErro("error", "Vínculo Ausente", "Volte para a ficha do aluno e tente abrir novamente.");
      return;
    }

    const dataIso = brParaIso(dataAvaliacao);
    if (!dataIso) {
      abrirErro("warning", "Data Inválida", "Informe a data da avaliação no formato DD/MM/AAAA.");
      return;
    }

    const pesoNum = parseNumeroBr(peso);
    if (pesoNum === null || pesoNum < 20 || pesoNum > 350) {
      abrirErro("warning", "Peso Obrigatório", "Informe um peso corporal válido entre 20 kg e 350 kg.");
      return;
    }

    if (!temAlgumaDobra && !temAlgumaPerimetria) {
      abrirErro(
        "warning",
        "Preencha as Medidas",
        "Informe as dobras cutâneas (Adipometria) e/ou as circunferências (Perimetria) para salvar."
      );
      return;
    }

    let calcFinal = null;
    if (temAlgumaDobra) {
      const idadeNum = parseNumeroBr(idade);
      if (idadeNum === null) {
        abrirErro("warning", "Idade Obrigatória", "Informe a idade do aluno para calcular o protocolo de Pollock.");
        return;
      }
      calcFinal = calcularAdipometria({
        protocolo,
        sexo,
        idade: Math.round(idadeNum),
        pesoKg: pesoNum,
        dobras: dobrasObj,
        metaGorduraPct: parseNumeroBr(metaGorduraPct),
      });
      if (!calcFinal.valido) {
        abrirErro("warning", "Revise as Dobras Cutâneas", calcFinal.erro || "Complete as dobras do protocolo.");
        return;
      }
    }

    let tipoAvaliacao: TipoAvaliacao = "adipometria";
    if (temAlgumaDobra && temAlgumaPerimetria) tipoAvaliacao = "completa";
    else if (!temAlgumaDobra && temAlgumaPerimetria) tipoAvaliacao = "perimetria";

    const metadata: MetadataAvaliacao = {
      separacao_mme_v2: true,
      protocolo_adipometria: calcFinal ? protocolo : null,
      equacao_gordura: calcFinal ? "siri" : null,
      sexo_calculo: sexo,
      idade_calculo: parseNumeroBr(idade) ? Math.round(Number(parseNumeroBr(idade))) : null,
      soma_dobras_mm: calcFinal ? calcFinal.somaDobrasMm : null,
      densidade_corporal: calcFinal ? calcFinal.densidadeCorporal : null,
      altura_cm: parseNumeroBr(alturaCm),
      meta_gordura_pct: parseNumeroBr(metaGorduraPct),
      peso_proposto_kg: calcFinal ? calcFinal.pesoPropostoKg : null,
      ajuste_peso_kg: calcFinal ? calcFinal.ajustePesoKg : null,
      objetivo_avaliacao: objetivo || null,
      rcq_medido: resultadoRcq.valor,
      imc_medido: resultadoImc.valor,
    };

    setLoading(true);
    try {
      const { error } = await supabase.from("aluno_evolucao").insert([
        {
          conexao_id: conexaoId,
          data_registro: dataIso,
          tipo_avaliacao: tipoAvaliacao,
          origem_leitura: "manual",
          peso: pesoNum,
          percentual_gordura: calcFinal ? calcFinal.percentualGordura : null,
          massa_magra: calcFinal ? calcFinal.massaMagraKg : null,
          massa_de_gordura: calcFinal ? calcFinal.massaGordaKg : null,
          massa_muscular_esqueletica: null,
          dobras_cutaneas: temAlgumaDobra ? dobrasObj : {},
          perimetria: temAlgumaPerimetria ? perimetriaObj : {},
          metadata_avaliacao: metadata,
          observacoes: observacoes.trim() || null,
        },
      ]);

      if (error) throw error;

      const tipoLabel =
        tipoAvaliacao === "completa"
          ? "ADIPOMETRIA + PERIMETRIA"
          : tipoAvaliacao === "perimetria"
            ? "PERIMETRIA REGISTRADA"
            : "ADIPOMETRIA REGISTRADA";

      setModalSucesso({
        visivel: true,
        tipoLabel,
        peso: `${pesoNum.toFixed(1).replace(".", ",")} kg`,
        gordura: calcFinal ? `${calcFinal.percentualGordura.toFixed(1).replace(".", ",")}%` : "--",
        massaMagra: calcFinal ? `${calcFinal.massaMagraKg.toFixed(1).replace(".", ",")} kg` : "--",
      });
    } catch (err: any) {
      abrirErro("error", "Erro ao Salvar", err?.message || "Não foi possível salvar a avaliação agora.");
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    perimetriaAberta,
    setPerimetriaAberta,
    feedback,
    fecharFeedback: () => setFeedback((prev) => ({ ...prev, visivel: false })),
    modalSucesso,
    concluirESair: () => {
      setModalSucesso((prev) => ({ ...prev, visivel: false }));
      navigation.goBack();
    },
    cancelar: () => navigation.goBack(),
    salvarAvaliacao,

    dataAvaliacao,
    setDataAvaliacao: (t: string) => setDataAvaliacao(formatarDataMask(t)),
    protocolo,
    setProtocolo,
    sexo,
    setSexo,
    idade,
    setIdade,
    peso,
    setPeso,
    alturaCm,
    setAlturaCm,
    metaGorduraPct,
    setMetaGorduraPct,
    objetivo,
    setObjetivo,
    observacoes,
    setObservacoes,

    dobrasObrigatorias,
    resultadoAdipo,
    resultadoImc,
    resultadoRcq,
    simetriaBracos,
    simetriaCoxas,

    peitoral,
    setPeitoral,
    axilarMedia,
    setAxilarMedia,
    triceps,
    setTriceps,
    subescapular,
    setSubescapular,
    abdominal,
    setAbdominal,
    suprailiaca,
    setSuprailiaca,
    coxa,
    setCoxa,

    pescoco,
    setPescoco,
    ombros,
    setOmbros,
    torax,
    setTorax,
    bracoDirRelaxado,
    setBracoDirRelaxado,
    bracoEsqRelaxado,
    setBracoEsqRelaxado,
    bracoDirContraido,
    setBracoDirContraido,
    bracoEsqContraido,
    setBracoEsqContraido,
    antebracoDir,
    setAntebracoDir,
    antebracoEsq,
    setAntebracoEsq,
    cintura,
    setCintura,
    abdomen,
    setAbdomen,
    quadril,
    setQuadril,
    coxaDir,
    setCoxaDir,
    coxaEsq,
    setCoxaEsq,
    panturrilhaDir,
    setPanturrilhaDir,
    panturrilhaEsq,
    setPanturrilhaEsq,
  };
}