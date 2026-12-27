import { useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "../services/supabase";
import { sairDaConta } from "../services/auth/sair-da-conta";

const MENSAGEM_PADRAO_EXCLUSAO =
  "Não foi possível excluir sua conta agora. Seus dados continuam intactos e você segue conectado. Tente novamente em instantes.";

type ResultadoExclusao = { ok: true } | { ok: false; mensagem: string };

async function mensagemDoErro(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    const status = error.context?.status;
    if (status === 401) {
      return "Sua sessão expirou. Entre novamente no app e repita a exclusão da conta.";
    }
    try {
      const corpo = await error.context.json();
      if (corpo?.error) {
        return `Não foi possível concluir a exclusão (${corpo.error}). Sua conta continua ativa. Tente novamente em instantes.`;
      }
    } catch {
      return MENSAGEM_PADRAO_EXCLUSAO;
    }
  }
  return MENSAGEM_PADRAO_EXCLUSAO;
}

async function excluirContaNoServidor(): Promise<ResultadoExclusao> {
  try {
    const { data, error } = await supabase.functions.invoke("delete-user-account", { method: "POST" });
    if (error) return { ok: false, mensagem: await mensagemDoErro(error) };
    if (data?.ok !== true) return { ok: false, mensagem: MENSAGEM_PADRAO_EXCLUSAO };
    return { ok: true };
  } catch (err) {
    console.log("[DeleteAccount] Erro inesperado na exclusão:", err);
    return { ok: false, mensagem: MENSAGEM_PADRAO_EXCLUSAO };
  }
}

export function useDeleteAccount() {
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showError, setShowError] = useState(false);

  const openDeleteModal = () => setShowDeleteModal(true);

  const closeDeleteModal = () => {
    if (!deletingAccount) setShowDeleteModal(false);
  };

  const confirmDeleteAccount = async (navigation: any) => {
    setDeletingAccount(true);
    try {
      const resultado = await excluirContaNoServidor();
      if (!resultado.ok) {
        setShowDeleteModal(false);
        setErrorMessage(resultado.mensagem);
        setShowError(true);
        return;
      }
      setShowDeleteModal(false);
      await sairDaConta({ scope: "local" }).catch(() => {});
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } finally {
      setDeletingAccount(false);
    }
  };

  const closeError = () => {
    setShowError(false);
    setErrorMessage(null);
  };

  return {
    showDeleteModal,
    deletingAccount,
    errorMessage,
    showError,
    openDeleteModal,
    closeDeleteModal,
    confirmDeleteAccount,
    closeError,
  };
}
