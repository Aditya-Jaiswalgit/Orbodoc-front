import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@/styles/index.css";
import { installApiBaseRewrite } from "@/config/api";

installApiBaseRewrite();

createRoot(document.getElementById("root")!).render(<App />);
