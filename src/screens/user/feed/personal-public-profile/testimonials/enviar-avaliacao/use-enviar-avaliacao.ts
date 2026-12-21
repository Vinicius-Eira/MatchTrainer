import { useCallback, useEffect, useState } from "react";
import {
  buscarResumoAvaliacoes,
  enviarAvaliacaoPersonal,
  type ResumoAvaliacoes,
} from "../../../../../../services/avaliacoes/avaliacoes-service";

export function useEnviarAvaliacao(personalId: string | null | undefined, onEnviada?: () => void) {
  const [resumo, setResumo] = useState<ResumoAvaliacoes | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    if (!personalId) return;
    buscarResumoAvaliacoes(personalId).then((r) => {
      if (ativo) setResumo(r);
    });
    return () => {
      ativo = false;
    };
  }, [personalId]);

  const enviar = useCallback(async () => {
    if (!personalId || enviando) return;
    if (nota < 1) {
      setErro("Escolha de 1 a 5 estrelas.");
      return;
    }
    setErro(null);
    setEnviando(true);
    const res = await enviarAvaliacaoPersonal(personalId, nota, comentario);
    setEnviando(false);

    if (!res.ok) {
      setErro(res.error);
      if (res.jaAvaliou) {
        const atualizado = await buscarResumoAvaliacoes(personalId);
        if (atualizado) setResumo(atualizado);
      }
      return;
    }

    setResumo(res.resumo);
    setNota(0);
    setComentario("");
    onEnviada?.();
  }, [personalId, enviando, nota, comentario, onEnviada]);

  return { resumo, nota, setNota, comentario, setComentario, enviando, erro, enviar };
}
