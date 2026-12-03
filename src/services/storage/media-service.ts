import { supabase } from "../supabase";

export async function uploadImageToStorage(
  uri: string,
  userId: string,
  pasta: "avatar" | "capa" | "galeria"
): Promise<string> {
  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();

  const filePath = `${userId}/${pasta}-${Date.now()}.jpg`;

  const { error } = await supabase.storage.from("media").upload(filePath, arrayBuffer, {
    contentType: "image/jpeg",
    upsert: true,
  });

  if (error) throw error;

  const { data } = supabase.storage.from("media").getPublicUrl(filePath);
  return data.publicUrl;
}
