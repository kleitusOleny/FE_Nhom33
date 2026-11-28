import { RouterProvider } from "react-router-dom";
import { useEffect } from "react";
import { router } from "./route/Router";
import { Toaster } from "@/components/common/Toaster";

function App() {
    useEffect(() => {
        const theme = localStorage.getItem("theme");
        document.documentElement.classList.toggle("dark", theme === "dark");
    }, []);

    return (
        <>
            <RouterProvider router={router} />
            <Toaster />
        </>
    );
}

export default App;
