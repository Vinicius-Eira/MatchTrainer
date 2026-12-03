import { uploadImageToStorage } from "../../../../../services/storage/media-service";

const PASTA_MAP: Record<string, "avatar" | "capa" | "galeria"> = {
  avatar: "avatar",
  capa: "capa",
  feed: "galeria",
};

export async function uploadImagemVitrine(
  userId: string,
  pasta: "capa" | "avatar" | "feed",
  uri: string
): Promise<string> {
  return uploadImageToStorage(uri, userId, PASTA_MAP[pasta] || "galeria");
}
