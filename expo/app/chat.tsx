import { Redirect, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { Conversation, type Message } from "@/components/dc/Conversation";
import { useAccount } from "@/lib/account";
import { getChat, sendChatMessage } from "@/lib/api.gen";

export default function ChatScreen() {
  const { ready, signedIn } = useAccount();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [failed, setFailed] = useState(false);
  const loaded = useRef(false);

  const load = useCallback(() => {
    getChat({}).then(
      (chat) => {
        loaded.current = true;
        setFailed(false);
        setMessages(chat.messages);
      },
      () => {
        if (!loaded.current) setFailed(true);
      },
    );
  }, []);
  // The shop answers while this is open: the conversation is read again every few seconds, only while in view.
  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      load();
      const timer = setInterval(load, 6000);
      return () => clearInterval(timer);
    }, [signedIn, load]),
  );

  if (ready && !signedIn) return <Redirect href="/acceso" />;

  return (
    <Conversation
      place="Mensajes"
      me="customer"
      messages={messages}
      failed={failed}
      onRetry={load}
      empty="Escríbenos lo que necesites: una duda, un cambio de cita o un servicio que no ves en la lista."
      onSend={async (text) => {
        const sent = await sendChatMessage({ message: text });
        setMessages((list) => [...(list ?? []), sent]);
      }}
    />
  );
}
