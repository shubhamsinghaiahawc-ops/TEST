import { useChatToggle } from "@livekit/components-react";

function ChatToggleButton() {
  const { toggleChat, isChatOpen } = useChatToggle();

  return (
    <button
      onClick={toggleChat}
      className="bg-blue-600 text-white px-3 py-2 rounded"
    >
      {isChatOpen ? "Close Chat" : "Open Chat"}
    </button>
  );
}

export default ChatToggleButton;
