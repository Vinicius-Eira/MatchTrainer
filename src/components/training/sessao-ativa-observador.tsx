import { useEffect } from "react";
import { AppState } from "react-native";
import { mostrarTreinoAtivo, ocultarTreinoAtivo } from "../../services/notificacoes/lembretes-locais";
import { useSessaoAtiva } from "../../services/treino/sessao-ativa";

export function SessaoAtivaObservador() {
  useEffect(() => {
    useSessaoAtiva.getState().hidratar();

    const assinatura = AppState.addEventListener("change", (estado) => {
      const loja = useSessaoAtiva.getState();
      if (estado === "inactive" || estado === "background") {
        loja.salvarAgora();
      }
      if (estado === "background" && loja.rascunho) {
        const { treinoNome, iniciadoEm, treinoId, conexaoId } = loja.rascunho;
        mostrarTreinoAtivo(treinoNome, iniciadoEm, { treinoId, conexaoId });
      }
      if (estado === "active") {
        ocultarTreinoAtivo();
      }
    });

    return () => assinatura.remove();
  }, []);

  return null;
}
