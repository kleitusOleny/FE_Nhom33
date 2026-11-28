import {createBrowserRouter} from "react-router-dom";
import Error from "./Error.tsx";
import Layout from "./Layout.tsx";
import Home from "../components/Home.tsx";
import Login from "../components/authentication/Login.tsx";
import Register from "../components/authentication/Register.tsx";
import { ChatBoxComponent } from "@/components/chat";
import Contacts from "@/components/Contacts";
import Settings from "@/components/Settings";

export const router = createBrowserRouter([
    {
        path: "/",
        errorElement: <Error/>,

        element: <Layout/>,
        children: [
            {
                index: true,
                element: <Home/>,
            },
            {
                path:"login",
                element: <Login/>,
            },
            {
                path:"register",
                element: <Register/>,
            },
            {
                path:"chat",
                element: <ChatBoxComponent />,
            },
            {
                path:"contacts",
                element: <Contacts />,
            },
            {
                path:"settings",
                element: <Settings />,
            },
            {
                path: "error",
                element: <Error />,
            },
            {
                path: "*",
                element: <Error />,
            },
        ]
    }
])