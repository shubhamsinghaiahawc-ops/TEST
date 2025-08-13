import { useChat } from "@livekit/components-react";

function CustomChat() {
  const { chatMessages, send, isSending } = useChat();

  return (
    <div className="chat-panel bg-blue-800 w-96 h-full p-4 rounded-lg shadow-lg absolute bottom-0 right-0">
      <div className="messages-list">
        {chatMessages.map((msg) => (
          <div key={msg.timestamp} className="message-item">
            <strong>{msg.from?.identity}:</strong> {msg.message}
          </div>
        ))}
      </div>
    </div>
  );
}
export default CustomChat;
