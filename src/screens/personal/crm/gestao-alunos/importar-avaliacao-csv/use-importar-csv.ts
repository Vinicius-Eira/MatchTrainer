import { useState } from "react";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { calcularIdadeNaData, normalizarSexoBiologico } from "../../../../../domain/avaliacao-fisica/calculations";
import {
  gerarConteudoCsvModelo,
  parseCsvAvaliacoes,
  ResultadoParseCsv,
} from "../../../../../services/csv/avaliacao-csv";
import { supabase } from "../../../../../services/supabase";

async function lerTextoArquivo(uri: string): Promise<string> {
  const fsAny = FileSystem as any;
  try {
    if (fsAny?.File) {
      const f = new fsAny.File(uri);
      if (typeof f.text === "function") {
        return await f.text();
      }
    }
  } catch {}

  try {
    if (typeof fsAny?.readAsStringAsync === "function") {
      return await fsAny.readAsStringAsync(uri);
    }
  } catch {}

  const resp = await fetch(uri);
  return await resp.text();
}

export function useImportarCsv(route: any, navigation: any) {
  const { conexaoId, aluno } = route?.params || {};

  const [lendoArquivo, setLendoArquivo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [baixandoModelo, setBaixandoModelo] = useState(false);
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoParseCsv | null>(null);
  const [modoDuplicadas, setModoDuplicadas] = useState<"ignorar" | "atualizar">("ignorar");

  const [feedback, setFeedback] = useState<{
    visivel: boolean;
    tipo: "error" | "warning" | "success";
    titulo: string;
    mensagem: string;
    sairAoFechar?: boolean;
  }>({ visivel: false, tipo: "warning", titulo: "", mensagem: "" });

  const mostrarFeedback = (
    tipo: "error" | "warning" | "success",
    titulo: string,
    mensagem: string,
    sairAoFechar = false
  ) => {
    setFeedback({ visivel: true, tipo, titulo, mensagem, sairAoFechar });
  };

  const fecharFeedback = () => {
    const deveSair = feedback.sairAoFechar;
    setFeedback((prev) => ({ ...prev, visivel: false, sairAoFechar: false }));
    if (deveSair) navigation.goBack();
  };

  const baixarModeloCsv = async () => {
    setBaixandoModelo(true);
    try {
      const conteudo = gerarConteudoCsvModelo();
      const nome = "Modelo_Avaliacoes_MatchTrainer.csv";
      const fsAny = FileSystem as any;
      let uriModelo = "";

      if (fsAny?.File && fsAny?.Paths?.cache) {
        const file = new fsAny.File(fsAny.Paths.cache, nome);
        if (file.exists) file.delete();
        file.create();
        file.write(conteudo);
        uriModelo = file.uri;
      } else if (fsAny?.cacheDirectory && typeof fsAny?.writeAsStringAsync === "function") {
        uriModelo = `${fsAny.cacheDirectory}${nome}`;
        await fsAny.writeAsStringAsync(uriModelo, conteudo);
      } else {
        throw new Error("Sistema de arquivos indisponível neste aparelho.");
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uriModelo, {
          UTI: "public.comma-separated-values-text",
          mimeType: "text/csv",
          dialogTitle: "Modelo CSV — MatchTrainer",
        });
      } else {
        mostrarFeedback("warning", "Compartilhamento Indisponível", "Não foi possível exportar o arquivo modelo.");
      }
    } catch (err: any) {
      mostrarFeedback("error", "Erro ao Gerar Modelo", err?.message || "Não foi possível criar o CSV modelo.");
    } finally {
      setBaixandoModelo(false);
    }
  };

  const selecionarArquivoCsv = async () => {
    if (!conexaoId) {
      mostrarFeedback("error", "Vínculo Ausente", "Volte para a ficha do aluno e tente novamente.");
      return;
    }

    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["text/csv", "text/comma-separated-values", "application/vnd.ms-excel", "text/plain", "*/*"],
        copyToCacheDirectory: true,
      });

      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const nome = asset.name || "avaliacoes.csv";

      if (!nome.toLowerCase().endsWith(".csv") && !nome.toLowerCase().endsWith(".txt")) {
        mostrarFeedback(
          "warning",
          "Formato Inválido",
          "Selecione um arquivo no formato .CSV exportado do Excel ou Google Sheets."
        );
        return;
      }

      setLendoArquivo(true);
      setNomeArquivo(nome);

      const [conteudo, existentesRes] = await Promise.all([
        lerTextoArquivo(asset.uri),
        supabase
          .from("aluno_evolucao")
          .select("id, data_registro, tipo_avaliacao")
          .eq("conexao_id", conexaoId),
      ]);

      const parsed = parseCsvAvaliacoes({
        conteudo,
        existentesNoBanco: existentesRes.data || [],
        sexoAlunoPadrao: normalizarSexoBiologico(aluno?.genero),
        idadeAlunoPadrao: calcularIdadeNaData(aluno?.data_nascimento),
        alturaAlunoPadrao: aluno?.altura ? Number(aluno.altura) : null,
      });

      setResultado(parsed);
    } catch (err: any) {
      setResultado(null);
      mostrarFeedback("error", "Erro ao Ler CSV", err?.message || "Não foi possível interpretar este arquivo CSV.");
    } finally {
      setLendoArquivo(false);
    }
  };

  const confirmarImportacao = async () => {
    if (!resultado || !conexaoId) return;

    const linhasValidas = resultado.linhas.filter((l) => l.valida);
    if (linhasValidas.length === 0) {
      mostrarFeedback(
        "warning",
        "Nenhuma Linha Válida",
        "Corrija os erros apontados na planilha e importe novamente."
      );
      return;
    }

    const paraInserir = linhasValidas.filter((l) => !l.duplicadaNoBanco);
    const paraAtualizar = modoDuplicadas === "atualizar" ? linhasValidas.filter((l) => l.duplicadaNoBanco && l.idExistenteBanco) : [];

    if (paraInserir.length === 0 && paraAtualizar.length === 0) {
      mostrarFeedback(
        "warning",
        "Nada para Importar",
        'Todas as linhas válidas já existem no histórico. Troque para "Atualizar existentes" se desejar sobrescrevê-las.'
      );
      return;
    }

    setSalvando(true);
    try {
      if (paraInserir.length > 0) {
        const payloads = paraInserir.map((l) => ({
          conexao_id: conexaoId,
          data_registro: l.dataRegistroIso,
          tipo_avaliacao: l.tipoAvaliacao,
          origem_leitura: "csv",
          peso: l.peso,
          percentual_gordura: l.percentualGordura,
          massa_muscular_esqueletica: l.massaMuscularEsqueletica,
          massa_magra: l.massaMagra,
          massa_de_gordura: l.massaDeGordura,
          agua_corporal: l.aguaCorporal,
          gordura_visceral: l.gorduraVisceral,
          taxa_metabolica_basal: l.taxaMetabolicaBasal,
          dobras_cutaneas: l.dobrasCutaneas,
          perimetria: l.perimetria,
          metadata_avaliacao: l.metadata,
          observacoes: l.observacoes,
        }));

        const { error: errIns } = await supabase.from("aluno_evolucao").insert(payloads);
        if (errIns) throw errIns;
      }

      for (const l of paraAtualizar) {
        const { error: errUpd } = await supabase
          .from("aluno_evolucao")
          .update({
            origem_leitura: "csv",
            peso: l.peso,
            percentual_gordura: l.percentualGordura,
            massa_muscular_esqueletica: l.massaMuscularEsqueletica,
            massa_magra: l.massaMagra,
            massa_de_gordura: l.massaDeGordura,
            agua_corporal: l.aguaCorporal,
            gordura_visceral: l.gorduraVisceral,
            taxa_metabolica_basal: l.taxaMetabolicaBasal,
            dobras_cutaneas: l.dobrasCutaneas,
            perimetria: l.perimetria,
            metadata_avaliacao: l.metadata,
            observacoes: l.observacoes,
          })
          .eq("id", l.idExistenteBanco);
        if (errUpd) throw errUpd;
      }

      const ignoradasErro = resultado.totalComErro;
      const resumoMsg = [
        paraInserir.length > 0 ? `${paraInserir.length} nova(s) adicionada(s)` : null,
        paraAtualizar.length > 0 ? `${paraAtualizar.length} atualizada(s)` : null,
        ignoradasErro > 0 ? `${ignoradasErro} linha(s) com erro foram bloqueadas e não salvas` : null,
      ]
        .filter(Boolean)
        .join(" • ");

      mostrarFeedback("success", "Importação Concluída!", resumoMsg, true);
    } catch (err: any) {
      mostrarFeedback("error", "Erro ao Importar", err?.message || "Falha ao gravar as avaliações no banco.");
    } finally {
      setSalvando(false);
    }
  };

  return {
    lendoArquivo,
    salvando,
    baixandoModelo,
    nomeArquivo,
    resultado,
    modoDuplicadas,
    setModoDuplicadas,
    feedback,
    fecharFeedback,
    baixarModeloCsv,
    selecionarArquivoCsv,
    confirmarImportacao,
    cancelar: () => navigation.goBack(),
  };
}