import { SHARE_SIZE, shareImage } from "@/lib/share-image";

export const alt = "CompanyHub: company-wise LeetCode questions";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage("The exact questions they’ll ask.", "Company-wise LeetCode questions, ranked by how often they come up. Free.");
}
