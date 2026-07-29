import { createSlice } from "@reduxjs/toolkit";

type UnreadMessages = Record<string, number>;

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

type Message = {
  id: string;
  content: string;
  sender_id: string;
  read_by: string[];
};

type MessagesState = Record<string, Message[]>;

const chatSlice = createSlice({
  name: "chat",
  initialState: {
    unreadMessages: <UnreadMessages> {},
    chats: [] as Conversation[],
    isLoadingChats: false,
    // messages: {} as MessagesState,
  },
  reducers: {
    incrementUnread: (state, action) => {
        const id = action.payload;
        if (state.unreadMessages[id] === undefined) {
            state.unreadMessages[id] = 0;
        }
        state.unreadMessages[id] += 1;
    },
    setUnread: (state, action) => {
      state.unreadMessages = action.payload; 
    },
    setLastMessage: (state, action) => {
      const {conversationId, message} = action.payload;

      const chat = state.chats.find(c => c.id === conversationId);

       if (chat) {
        chat.last_message = message.content;
        chat.last_message_time = new Date().toISOString();
        chat.last_sender_id = message.sender_id;
      }
    },
     setChats: (state, action) => {
      state.chats = action.payload; 
    },
    clearUnread: (state, action) => {
        const id = action.payload;
        state.unreadMessages[id] = 0;
    },
    setLoadingChats: (state, action) => {
      state.isLoadingChats = action.payload;
    }
  },
});

export const { incrementUnread, clearUnread, setUnread, setLastMessage, setChats, setLoadingChats } = chatSlice.actions;
export default chatSlice.reducer;