import { refreshSession } from "./session";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { persistor, store } from "./redux/store.js";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";

// Display a local placeholder without changing any saved URL.
document.addEventListener("error", ({ target }) => {
  if (target instanceof HTMLImageElement && target.getAttribute("src") !== "/image-unavailable.svg") {
    target.src = "/image-unavailable.svg";
  }
}, true);

window.addEventListener("focus", () => {
  if (store.getState().user.currentUser && !store.getState().user.loading) refreshSession();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <PersistGate loading={null} onBeforeLift={refreshSession} persistor={persistor}>
      <App />
    </PersistGate>
  </Provider>
);
