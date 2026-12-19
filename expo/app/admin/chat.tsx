import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { Conversation, type Message } from "@/components/dc/Conversation";
import { getAdminChat, replyAdminChat } from "@/lib/api.gen";

export default function AdminChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("Mensajes");
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);

  const load = useCallback(() => {
    getAdminChat({ id }).then(
      (chat) => {
        loaded.current = true;
        setFailed(false);
        setName(chat.username ? `${chat.fullName} · @${chat.username}` : chat.fullName);
        setMessages(chat.messages);
      },
      () => {
        if (!loaded.current) setFailed(true);
      },
    );
  }, [id]);
  // The customer answers while this is open: read again every few seconds, only while in view.
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(load, 6000);
      return () => clearInterval(timer);
    }, [load]),
  );

  return (
    <Conversation
      place={name}
      me="shop"
      messages={messages}
      failed={failed}
      onRetry={load}
      empty="Todavía no hay mensajes en esta conversación."
      onSend={async (text) => {
        const sent = await replyAdminChat({ id, message: text });
        setMessages((list) => [...(list ?? []), sent]);
      }}
    />
  );
}
