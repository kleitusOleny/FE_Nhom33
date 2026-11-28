import { Group } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { CreateRoom } from "@/components/room/CreateRoom.tsx";
import { setOpenCreateRoom, setOpenJoinRoom } from "@/store/slice/chatSlice";
import JoinRoom from "@/components/room/JoinRoom.tsx";
import { useState } from "react";

export default function RoomMenu() {
    const openCreateRoom = useAppSelector((state) => state.chat.openCreateRoom)
    const openJoinRoom = useAppSelector((state) => state.chat.openJoinRoom)
    const [openMenuItem, setOpenMenuItem] = useState<boolean>(false)
    const dispatch = useAppDispatch();

    return (<>
        <div className={`${openMenuItem && "bg-neutral-300/30"} p-2 rounded-lg`}
            onMouseEnter={() => setOpenMenuItem(true)} onMouseLeave={() => setOpenMenuItem(false)}>
            <Group />
            <div
                className={`top-13 p-1 absolute bg-white dark:bg-gray-800 overflow-hidden rounded shadow ${!openMenuItem && "hidden"}`}
            >
                <ul className="w-40">
                    <li className="text-sm rounded transition-all duration-300 hover:px-5 cursor-pointer hover:bg-neutral-300/40 py-2 px-4" onClick={() => dispatch(setOpenCreateRoom(true))}>Tạo nhóm</li>
                    <li className="text-sm rounded transition-all duration-300 hover:px-5 cursor-pointer hover:bg-neutral-300/40 py-2 px-4" onClick={() => dispatch(setOpenJoinRoom(true))}>Tham gia nhóm</li>
                </ul>
            </div>
        </div>
        {openCreateRoom && <CreateRoom />}
        {openJoinRoom && <JoinRoom />}
    </>
    )
}