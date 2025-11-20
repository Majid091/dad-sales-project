import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initDebugKit } from './debug-kit';
import { store } from "@/store/store";
import { Provider } from "react-redux";

initDebugKit({ endpoint: 'YOUR_EDGE_FUNCTION_URL' });

createRoot(document.getElementById("root")!).render(
    <Provider store={store}>
        <App />
    </Provider>
);
