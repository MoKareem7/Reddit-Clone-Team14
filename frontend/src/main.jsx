// ==================== SHARED IMPORTS ====================

import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App.jsx";
import { ThemeProvider } from "./shared/hooks/useTheme";


// ==================== TEAM 1 - AUTH PROVIDER ====================

import { AuthProvider } from "./features/auth/AuthContext";


// ==================== SHARED STYLES ====================

import "./styles/variables.css";
import "./styles/global.css";
import "./styles/layout.css";


// ==================== TEAM 2 - POST STYLES ====================

import "./styles/posts.css";
import "./styles/post-form.css";
import "./styles/ai-summary.css";


// ==================== APPLICATION ROOT ====================

ReactDOM.createRoot(
    document.getElementById("root")
).render(

    <React.StrictMode>

        <ThemeProvider>

            <BrowserRouter>

                <AuthProvider>

                    <App />

                </AuthProvider>

            </BrowserRouter>

        </ThemeProvider>

    </React.StrictMode>

);