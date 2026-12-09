import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

// Styles: order matters (colours first, then base styles, then the layout)
import "./styles/variables.css";
import "./styles/global.css";
import "./styles/layout.css";

import App from "./App.jsx";
import { AuthProvider } from "./features/auth/AuthContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);