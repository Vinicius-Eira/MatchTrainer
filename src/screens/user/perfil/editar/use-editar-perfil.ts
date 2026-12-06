import { useEffect, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import type { FeedbackModalVariant } from "../../../../components/ui/feedback-modal";
import { useLocationPicker, type GPSMotivo } from "../../../../hooks/use-location-picker";
import { supabase } from "../../../../services/supabase";
import { uploadImageToStorage } from "../../../../services/storage/media-service";

function validarDataBr(dataStr: string): string | null {
  if (!dataStr || dataStr.length !== 10) return null;
  const [dd, mm, yyyy] = dataStr.split("/").map(Number);
  if (!dd || !mm || !yyyy || yyyy < 1920 || yyyy > new Date().getFullYear() - 12) return null;
  const dt = new Date(yyyy, mm - 1, dd);
  if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

interface FeedbackState {
  visible: boolean;
  variant: FeedbackModalVariant;
  title: string;
  message: string;
}

export function useEditarPerfil(navigation: any) {
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [inputFocado, setInputFocado] = useState<string | null>(null);
  const [modalSucessoVisivel, setModalSucessoVisivel] = useState(false);

  const [nome, setNome] = useState("");
  const [genero, setGenero] = useState("");
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [fotoAlterada, setFotoAlterada] = useState(false);
  const [dataNascimento, setDataNascimento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cidade, setCidade] = useState("");
  const [bairro, setBairro] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const { buscando: buscandoLocal, buscarPorGPS, resolverCidadeDebounced } = useLocationPicker();
  const [peso, setPeso] = useState("");
  const [altura, setAltura] = useState("");
  const [metaPeso, setMetaPeso] = useState("");

  const [feedback, setFeedback] = useState<FeedbackState>({ visible: false, variant: "warning", title: "", message: "" });
  const closeFeedback = () => setFeedback((p) => ({ ...p, visible: false }));
  const showFeedback = (variant: FeedbackModalVariant, title: string, message: string) =>
    setFeedback({ visible: true, variant, title, message });

  const formatarWhatsApp = (t: string) => {
    let v = t.replace(/\D/g, "");
    if (v.length > 2) v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
    if (v.length > 7) v = v.replace(/(\d{5})(\d)/, "$1-$2");
    setTelefone(v.substring(0, 15));
  };

  const formatarData = (t: string) => {
    let v = t.replace(/\D/g, "");
    if (v.length > 2) v = v.replace(/^(\d{2})(\d)/g, "$1/$2");
    if (v.length > 5) v = v.replace(/^(\d{2})\/(\d{2})(\d)/g, "$1/$2/$3");
    setDataNascimento(v);
  };

  const formatarPeso = (t: string) => setPeso(t.replace(/[^0-9.,]/g, "").replace(",", "."));
  const formatarMetaPeso = (t: string) => setMetaPeso(t.replace(/[^0-9.,]/g, "").replace(",", "."));
  const formatarAltura = (t: string) => setAltura(t.replace(/[^0-9]/g, ""));

  useEffect(() => {
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data, error } = await supabase.from("usuarios").select("*").eq("id", user.id).single();
        if (error) throw error;
        if (data) {
          if (data.nome) setNome(data.nome);
          if (data.genero) {
            if (data.genero === "homem") setGenero("Masculino");
            else if (data.genero === "mulher") setGenero("Feminino");
            else setGenero("Outro");
          }
          if (data.foto_url) setFotoUri(data.foto_url);
          if (data.telefone) formatarWhatsApp(data.telefone);
          if (data.cidade) setCidade(data.cidade);
          if (data.bairro) setBairro(data.bairro);
          if (data.peso) setPeso(String(data.peso));
          if (data.altura) setAltura(String(data.altura));
          if (data.latitude) setLatitude(data.latitude);
          if (data.longitude) setLongitude(data.longitude);
          if (data.data_nascimento) {
            const [ano, mes, dia] = data.data_nascimento.split("-");
            setDataNascimento(`${dia}/${mes}/${ano}`);
          }
          const prefs = typeof data.preferencias === "string" ? JSON.parse(data.preferencias) : data.preferencias || {};
          if (prefs.meta_peso) setMetaPeso(String(prefs.meta_peso));
        }
      } catch (err) {
        console.log("Erro ao carregar perfil:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const escolherFoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      return showFeedback("warning", "Acesso Negado", "Precisamos de permissão para acessar suas fotos.");
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      setFotoUri(result.assets[0].uri);
      setFotoAlterada(true);
    }
  };

  const GPS_MSGS: Record<GPSMotivo, string> = {
    servico_desligado: "Ative os serviços de localização do dispositivo.",
    permissao_negada: "Precisamos do acesso a localização para detectar sua cidade.",
    timeout: "GPS demorou demais. Digite sua cidade manualmente.",
    erro_gps: "Falha no GPS. Digite manualmente.",
  };

  const buscarLocalizacao = async () => {
    const result = await buscarPorGPS();
    if (!result.ok) {
      showFeedback("warning", "Localização", GPS_MSGS[result.motivo]);
      return;
    }
    setLatitude(result.data.latitude);
    setLongitude(result.data.longitude);
    if (result.data.cidade) setCidade(result.data.cidade);
    if (result.data.bairro) setBairro(result.data.bairro);
  };

  const handleCidadeManual = (texto: string) => {
    setCidade(texto);
    if (!latitude) {
      resolverCidadeDebounced(texto, (lat, lon) => {
        setLatitude(lat);
        setLongitude(lon);
      });
    }
  };

  const handleSalvar = async () => {
    if (dataNascimento.trim().length > 0 && !validarDataBr(dataNascimento.trim())) {
      showFeedback("warning", "Data Inválida", "Informe uma data de nascimento real no formato DD/MM/AAAA.");
      return;
    }
    setSalvando(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não encontrado");

      const dataBanco = dataNascimento.trim().length === 10 ? validarDataBr(dataNascimento.trim()) : null;
      let generoDB: string | null = null;
      if (genero === "Masculino") generoDB = "homem";
      else if (genero === "Feminino") generoDB = "mulher";
      else if (genero === "Outro") generoDB = "outro";

      const { data: currentUser } = await supabase.from("usuarios").select("preferencias").eq("id", user.id).single();
      const novasPreferencias = { ...(currentUser?.preferencias || {}), meta_peso: metaPeso ? parseFloat(metaPeso.replace(",", ".")) : null };

      const payload: any = {
        nome: nome.trim(), genero: generoDB, telefone: telefone.trim(),
        cidade: cidade.trim(), bairro: bairro.trim(), data_nascimento: dataBanco,
        peso: peso ? parseFloat(peso.replace(",", ".")) : null,
        altura: altura ? parseFloat(altura) : null,
        latitude, longitude, preferencias: novasPreferencias,
      };

      if (fotoAlterada && fotoUri) {
        try {
          const urlPublica = await uploadImageToStorage(fotoUri, user.id, "avatar");
          payload.foto_url = urlPublica;
          setFotoUri(urlPublica);
          setFotoAlterada(false);
        } catch (uploadErr: any) {
          throw new Error(uploadErr?.message || "Falha ao enviar sua foto de perfil.");
        }
      }

      const { error } = await supabase.from("usuarios").update(payload).eq("id", user.id);
      if (error) throw error;
      setModalSucessoVisivel(true);
    } catch (error: any) {
      showFeedback("danger", "Erro ao Salvar", error.message);
    } finally {
      setSalvando(false);
    }
  };

  return {
    state: {
      loading, salvando, inputFocado, buscandoLocal, modalSucessoVisivel,
      nome, genero, fotoUri, dataNascimento, telefone, cidade, bairro,
      peso, altura, metaPeso, feedback,
    },
    actions: {
      setNome, setGenero, setCidade: handleCidadeManual, setBairro, setInputFocado,
      formatarData, formatarWhatsApp, formatarPeso, formatarMetaPeso, formatarAltura,
      escolherFoto, buscarLocalizacao, handleSalvar, closeFeedback,
      fecharModalSucesso: () => setModalSucessoVisivel(false),
      voltar: () => navigation.goBack(),
    },
  };
}
