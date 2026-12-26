import { store } from "./redux/store";
import { signInSuccess, signOutUserSuccess } from "./redux/user/userSlice";

// Redux remembers the profile for display. The server decides whether it is still valid.
export async function refreshSession() {
  const previous = store.getState().user.currentUser;
  try {
    const response = await fetch("/api/auth/session", { cache: "no-store" });
    if (response.status !== 401 && !response.ok) throw new Error();
    const data = response.ok ? await response.json() : null;
    if (previous === store.getState().user.currentUser) {
      store.dispatch(data?._id ? signInSuccess(data) : signOutUserSuccess());
    }
  } catch {
    if (previous === store.getState().user.currentUser) store.dispatch(signOutUserSuccess());
  }
}
