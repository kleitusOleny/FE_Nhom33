import type {WsReceiveMessage, WsReceiveMsgPayloadMap} from "@/socket/types/WebSocketMessageReceive"
import type {WsSendMsgPayloadMap} from "@/socket/types/WebsocketMessageSend";
import type {WebSocketEvent} from "@/socket/types/WebSoketMessage"
import { isDemoMode } from "@/services/demo/demoMode";
import { config } from "@/config";

type WsCallback<K extends keyof WsReceiveMsgPayloadMap> = (
    data: WsReceiveMessage<K>
) => void;

export type ConnectionState = "online" | "connecting" | "offline";

export class WebsocketInstance {
    private static instance: WebsocketInstance
    private static BASE_URL = config.wsUrl
    private socket: WebSocket | null = null
    private subscriber: Map<string, Function[]> = new Map()
    private queue: string[] = []
    private reconnectTimer: number | null = null
    private reconnectAttempt = 0
    private static readonly BASE_RECONNECT_DELAY = 1000
    private static readonly MAX_RECONNECT_DELAY = 30000
    public onInitConnection?: () => void
    public onConnectionLost?: (code: number) => void
    public onServerError?: () => void

    private connectionState: ConnectionState = "offline"
    private connListeners = new Set<(state: ConnectionState) => void>()
    private parseErrorListeners = new Set<(error: unknown) => void>()
    private onlineHandler = () => this.updateConnectionState()
    private offlineHandler = () => this.updateConnectionState()

    private constructor() {
        window.addEventListener("online", this.onlineHandler)
        window.addEventListener("offline", this.offlineHandler)
        this.updateConnectionState()
        this.connect()
    }

    public static getInstance() {
        if (!WebsocketInstance.instance) {
            WebsocketInstance.instance = new WebsocketInstance()
        }
        return WebsocketInstance.instance
    }

    public async connect(url: string = WebsocketInstance.BASE_URL) {
        if (this.socket &&
            (this.socket.readyState === WebSocket.OPEN ||
                this.socket.readyState === WebSocket.CONNECTING)) return
        this.clearReconnectTimer()

        if (import.meta.env.DEV && isDemoMode()) {
            const { DemoSocket } = await import("@/services/demo/DemoSocket");
            this.socket = new DemoSocket() as unknown as WebSocket;
        } else {
            this.socket = new WebSocket(url);
        }
        this.socket.onopen = () => {
            console.log("Connected to server successfully!")
            this.clearReconnectTimer()
            this.reconnectAttempt = 0
            this.updateConnectionState("online")

            while (this.queue.length > 0) {
                const msg = this.queue.shift()
                if (msg) this.socket?.send(msg)
            }

            if (this.onInitConnection) {
                this.onInitConnection()
            }
        }

        this.socket.onmessage = (event: MessageEvent) => {
            try {
                const response = JSON.parse(event.data)
                const messageEvent = response.event as WebSocketEvent
                this.emit(messageEvent, response)
            } catch (error) {
                this.emitParseError(error)
            }
        }

        this.socket.onclose = (event: CloseEvent) => {
            console.log("Connection closed", event.code, event.reason)
            if (this.onConnectionLost) {
                this.onConnectionLost(event.code)
            }
            this.socket = null
            this.updateConnectionState("offline")
            this.scheduleReconnect()
        }

        this.socket.onerror = (error: Event) => {
            console.log("Server error", error)
            if (this.onServerError) {
                this.onServerError()
            }
        }
    }

    private clearReconnectTimer() {
        if (this.reconnectTimer !== null) {
            window.clearTimeout(this.reconnectTimer)
            this.reconnectTimer = null
        }
    }

    private scheduleReconnect() {
        if (this.reconnectTimer !== null) return
        this.reconnectAttempt++
        const delay = Math.min(
            WebsocketInstance.BASE_RECONNECT_DELAY * Math.pow(2, this.reconnectAttempt - 1),
            WebsocketInstance.MAX_RECONNECT_DELAY
        )
        this.updateConnectionState("connecting")
        this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null
            this.connect()
        }, delay)
    }

    private updateConnectionState(newState?: ConnectionState) {
        const state = newState ?? (navigator.onLine ? "connecting" : "offline")
        if (this.connectionState !== state) {
            this.connectionState = state
            this.connListeners.forEach(cb => cb(state))
        }
    }

    public getConnectionState(): ConnectionState {
        return this.connectionState
    }

    public subscribeConnectionState(listener: (state: ConnectionState) => void) {
        this.connListeners.add(listener)
        return () => this.connListeners.delete(listener)
    }

    private emitParseError(error: unknown) {
        this.parseErrorListeners.forEach(cb => cb(error))
    }

    public subscribeParseError(listener: (error: unknown) => void) {
        this.parseErrorListeners.add(listener)
        return () => this.parseErrorListeners.delete(listener)
    }

    public send<K extends WebSocketEvent>(
        event: K,
        data: WsSendMsgPayloadMap[K]
    ) {
        const raw = JSON.stringify({action: "onchat", data: {event, data}})
        if (this.socket?.readyState === WebSocket.OPEN) {
            this.socket.send(raw)
        } else if (this.socket?.readyState === WebSocket.CONNECTING) {
            this.queue.push(raw)
        } else {
            this.queue.push(raw)
            this.connect()
        }
    }

    public subscribe<K extends WebSocketEvent>(
        event: K,
        callback: WsCallback<K>
    ) {
        if (!this.subscriber.has(event)) {
            this.subscriber.set(event, [])
        }
        this.subscriber.get(event)?.push(callback)

        return () => this.unsubscribe(event, callback)
    }

    private unsubscribe<K extends WebSocketEvent>(
        event: K,
        callback: WsCallback<K>
    ) {
        const listener = this.subscriber.get(event)
        if (listener) {
            this.subscriber.set(event, listener.filter(cb => cb !== callback))
        }
    }

    private emit<K extends WebSocketEvent>(
        event: K,
        data: WsReceiveMessage<K>
    ) {
        const listener = this.subscriber.get(event)
        if (listener) {
            listener.forEach(cb => cb(data))
        }
    }

    get getSocket() {
        return this.socket
    }

    public getSocketForBanner(): WebSocket | null {
        return this.socket
    }

    public destroy() {
        window.removeEventListener("online", this.onlineHandler)
        window.removeEventListener("offline", this.offlineHandler)
        this.clearReconnectTimer()
        this.socket = null
    }

}