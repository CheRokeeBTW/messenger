"use client";

import { useEffect, useState, useRef } from "react";
import { getConversations, getUsers, createConversation } from "../services/chat.services";
import Highlighter from "react-highlight-words";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { setUnread, setChats } from "../redux/slices/chatSlice";
import formatTime from "../helpers/formatTime";
import searchImg from "../../public/search.png";
import Image from "next/image";
import { setOnlineUsers } from "../redux/slices/onlineSlice";
import { Root } from "react-dom/client";
import { socket } from "../services/socket";
import { incrementUnread } from "../redux/slices/chatSlice";

type Participant = {
  id: string;
  username: string;
}

type Conversation = {
  id: string;
  is_group: boolean;
  created_at: string;
  participants: Participant[];
  last_message: string;
  last_message_time: string;
  last_sender_id: string;
};

type User = {
    email: string;
    id: string;
    username: string
};

type SidebarProps = {
  onSelectConversation: (conversation: Conversation) => void;
};

export default function Sidebar( {onSelectConversation}: SidebarProps ) {
    const chats = useSelector((state: RootState) => state.chat.chats)
    const [users, setUsers] = useState<User[]>([]);
    const [search, setSearch] = useState("");
    const messageNotifications = useSelector((state: RootState) => state.chat.unreadMessages);
    const onlineUsers = useSelector((state: RootState) => state.online.users);
    const user = useSelector((state: any) => state.auth.user); //remove any 
    const dispatch = useDispatch();
    const today: number = Number(new Date().toISOString().slice(8,10).replaceAll("-",""));
    let days: number;
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [, setTick] = useState(0);

    timerRef.current = setTimeout(() => {timerRef.current}, 3000);

    console.log(messageNotifications, "message Notifications final");

    //need that to update last msg time every 60secs
    useEffect(() => {
      const interval = setInterval(() => {
        setTick(t => t + 1);
      }, 60000);

      return () => clearInterval(interval);
    }, []);

            // useEffect(() => {
            // socket.on("receive_message", ({ conversationId, message }) => {
            //   dispatch(incrementUnread(conversationId));
            //   console.log('READ')
            //     return () => {
            //         socket.off("receive_message");
            //     };
            // })}, []);

    useEffect(() => {
        const getChats = async () => {
            try{
                const res = await getConversations();
                dispatch(setChats(res));
                const newObject: any = {};
                for(let r of res){
                  newObject[r.id] = Number(r.unread_count)
                };
                console.log('CONVERSATIONS:', res);
                dispatch(setUnread(newObject));
            }
            catch (err){
                console.error(err)
            }
        };

        getChats();
    }, []);

    useEffect(() => {
        const fetchUsers = async () => {
            if (search.length < 2) {
            setUsers([]);
            return;
            }

            try {
            const data = await getUsers(search);
            setUsers(data);
            } catch (err) {
            console.error(err);
            }
        };

        fetchUsers();
    }, [search]);

    console.log('chats are', chats);

    const handleSelectUser = async (user: User) => {
        try{
            const newConversation = await createConversation([user.id]);
            const res = await getConversations();

            dispatch(setChats(res));
            onSelectConversation(newConversation);

            setSearch("");
            setUsers([]);
        } catch (err){
            console.error(err);
        }
    };

        if(!user){
          return null
        }

  return (
    <div className="w-96 bg-white h-full flex flex-col">
      <div className="py-3 pl-6 flex gap-4">
        <Image 
        src={searchImg} 
        alt = "search"
        className="w-[1.3rem] h-[1.3rem] "
        />
        <input
          placeholder="Search..."
          className="w-full focus:outline-none rounded bg-white placeholder-gray-500 border-none text-black"
          value = {search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="flex-1 overflow-y-auto">
  {search.length > 1 ? (
    users.map((user) => (
      <div
        key={user.id}
        onClick={() => handleSelectUser(user)}
        className="p-2 hover:bg-gray-200 cursor-pointer text-black"
      >
        <Highlighter
            highlightClassName="bg-yellow-400 text-black"
            searchWords={[search]}
            autoEscape={true}
            textToHighlight={user.username}
        />
      </div>
    ))
  ) : (
    <div className="h-full overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    {chats.map((chat) => {
      const otherUser = chat.participants.find(
    (u) => u.id !== user.id
  );
      const isOnline = otherUser ? onlineUsers.includes(otherUser.id) : false;
      return (
      <div key={chat.id}
       className="flex justify-between p-2 px-6 text-black hover:cursor-pointer hover:bg-gray-200"
       onClick={() => onSelectConversation(chat)}
       >
        <div className="flex flex-col">
        <div className="flex gap-2">
        <span className="font-bold">{ otherUser?.username || "unknown" }</span>
        <span className={isOnline ? "text-green-500" : "text-gray-400"}>
          ●
        </span>
        </div>
        <div className="flex">
        <span className="text-[0.75rem] text-nowrap text-zinc-600">
          {chat?.last_message?.length > 40 
          ? (chat.last_message.slice(0,40) + "...")
          : (chat.last_message)
          }
          </span>
        </div>
        </div>
        <div className="flex w-full items-center">
          { messageNotifications[chat.id]
          ? (<span className="px-2 mr-1 text-nowrap rounded-full bg-blue-500 text-white">+ {messageNotifications[chat.id]}</span>)
          : ("")
          }
        </div>
        <div className="flex items-center">
          <span className="text mr-1 -gray-400 text-[0.9rem]">{chat.last_message_time ? formatTime(chat.last_message_time) : ""}</span>
        </div>
      </div>
    )})}
    </div>
  )}
</div>
    </div>
  );
}