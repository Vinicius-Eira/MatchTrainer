import { useState } from "react";
import { supabase } from "../services/supabase";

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
      const { error } = await supabase.rpc("delete_user_account");
      if (error) throw error;
      setShowDeleteModal(false);
      await supabase.auth.signOut();
      navigation.reset({ index: 0, routes: [{ name: "ChoiceScreen" }] });
    } catch (err: any) {
      setShowDeleteModal(false);
      setErrorMessage(
        err?.message || "Não foi possível excluir sua conta agora. Tente novamente mais tarde.",
      );
      setShowError(true);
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
