import { useState, useRef } from 'react';
import { Send, Smile } from 'lucide-react';
import { useChat, useSocket, useAuth } from '../../hooks';

const MessageInput = () => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef(null);

  const { sendMessage, selectedConversation } = useChat();
  const { emitTyping, emitStopTyping } = useSocket();
  const { user } = useAuth();

  const handleTyping = (e) => {
    setMessage(e.target.value);

    if (!selectedConversation) return;

    // Emit typing event
    if (!isTyping) {
      setIsTyping(true);
      emitTyping(selectedConversation._id, user.username);
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      emitStopTyping(selectedConversation._id);
    }, 1000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!message.trim()) return;

    // Stop typing
    if (isTyping) {
      setIsTyping(false);
      emitStopTyping(selectedConversation._id);
    }

    await sendMessage(message);
    setMessage('');
  };

  if (!selectedConversation) {
    return null;
  }

  return (
    <div className="border-t bg-white p-4">
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="button"
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <Smile className="w-6 h-6" />
        </button>

        <input
          type="text"
          value={message}
          onChange={handleTyping}
          placeholder="Type a message..."
          className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
        />

        <button
          type="submit"
          disabled={!message.trim()}
          className={`p-2 rounded-full transition-colors ${
            message.trim()
              ? 'bg-primary-600 text-white hover:bg-primary-700'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default MessageInput;