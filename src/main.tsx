import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "@fontsource-variable/noto-sans-kr";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow/latin-900.css";
import "@fontsource/barlow/latin-700-italic.css";
import "@fontsource/barlow/latin-900-italic.css";
import "./styles/global.scss";

// Route components manage scroll positions, including routes outside the shared layout.
window.history.scrollRestoration = "manual";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </StrictMode>
);