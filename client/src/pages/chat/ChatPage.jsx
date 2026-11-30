import { useEffect, useState } from "react";
import ChatLayout from "../../components/layout/ChatLayout";
import ChatWindow from "../../components/chat/ChatWindow";
import MessageToast from "../../components/ui/MessageToast";
import { useSocketStore } from "../../store/useSocketStore";
import { useChatStore } from "../../store/useChatStore";
import { useMessageNotifications } from "../../hooks/useMessageNotifications";

function ChatPage() {
  const [activeConversation, setActiveConversation] = useState(null);
  const connectionState = useSocketStore((state) => state.connectionState);
  const setActiveConversationId = useChatStore(
    (state) => state.setActiveConversationId
  );

  useMessageNotifications();

  useEffect(() => {
    setActiveConversationId(activeConversation?.id || null);
  }, [activeConversation?.id, setActiveConversationId]);

  return (
    <>
      <MessageToast />
      <ChatLayout
        activeConversationId={activeConversation?.id}
        activeConversation={activeConversation}
        onSelectConversation={setActiveConversation}
        connectionState={connectionState}
      >
        <ChatWindow
          activeConversation={activeConversation}
          onBack={() => setActiveConversation(null)}
        />
      </ChatLayout>
    </>
  );
}

export default ChatPage;
