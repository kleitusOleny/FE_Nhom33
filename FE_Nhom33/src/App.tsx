import { RouterProvider } from "react-router-dom";
import { useEffect } from "react";
import { router } from "./route/Router";
import { Toaster } from "@/components/common/Toaster";
import { ImageViewer } from "@/components/common/ImageViewer";
import { ConnectionBanner } from "@/components/common/ConnectionBanner";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { initTheme } from "@/utils/themeMode";

function App() {
    useEffect(() => {
        const cleanup = initTheme();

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

        return cleanup;
    }, []);

    return (
        <LanguageProvider>
            <ConnectionBanner />
            <RouterProvider router={router} />
            <Toaster />
            <ImageViewer />
        </LanguageProvider>
    );
}

export default App;
