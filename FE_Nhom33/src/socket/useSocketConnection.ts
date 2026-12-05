import {useDispatch} from "react-redux";
import {useEffect} from "react";
import {WebsocketInstance} from "@/socket/WebsocketInstance.ts";

export function useSocketConnection() {
    const dispatch = useDispatch()
    useEffect(() => {
        const ws = WebsocketInstance.getInstance()
        return () => {
            ws.onInitConnection = undefined
            ws.onConnectionLost = undefined
            ws.onServerError = undefined
        }
    }, [dispatch])
}