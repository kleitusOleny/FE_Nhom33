import { RouterProvider } from "react-router-dom";
import { useEffect } from "react";
import { router } from "./route/Router";
import { Toaster } from "@/components/common/Toaster";
import { ImageViewer } from "@/components/common/ImageViewer";

function App() {
    useEffect(() => {
        const theme = localStorage.getItem("theme");
        document.documentElement.classList.toggle("dark", theme === "dark");

        const savedFontSize = localStorage.getItem("chat_font_size");
        const fontSizeMap: Record<string, string> = {
            sm: "13px",
            base: "15px",
            lg: "17px",
        };
        document.documentElement.style.setProperty(
            "--chat-font-size",
            fontSizeMap[savedFontSize ?? "base"] ?? "15px"
        );
    }, []);

    return (
        <>
            <RouterProvider router={router} />
            <Toaster />
            <ImageViewer />
        </>
    );
}

export default App;
