import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";

export default function useDashboardTab() {
  const [params] = useSearchParams();
  const isAdmin = useSelector((state) => state.user.currentUser?.isAdmin);
  const tab = params.get("tab");
  return isAdmin && ["listings", "posts", "users", "contactdetails"].includes(tab)
    ? tab
    : "profile";
}
