import React, { useState, useRef, useEffect } from "react";
import "./Chat.css";
import {
  Send,
  Trash2,
  Download,
  User,
  Bot,
} from "lucide-react";

// Mock conversations data
const mockConversations = [
  {
    id: 1,
    title: "Math Help",
    lastMessage: "Can you explain quadratic equations?",
    timestamp: "2024-07-25T14:30:00Z",
    messageCount: 8,
  },
  {
    id: 2,
    title: "History Project",
    lastMessage: "I need information about World War II",
    timestamp: "2024-07-25T10:15:00Z",
    messageCount: 12,
  },
  {
    id: 3,
    title: "Chemistry Questions",
    lastMessage: "How does the periodic table work?",
    timestamp: "2024-07-24T16:45:00Z",
    messageCount: 6,
  },
];

const mockMessages = [
  {
    id: 1,
    content:
      "Hello! I'm Owly, your educational AI assistant. How can I help you today?",
    sender: "assistant",
    timestamp: "2024-07-25T14:30:00Z",
  },
  {
    id: 2,
    content: "Can you explain quadratic equations?",
    sender: "user",
    timestamp: "2024-07-25T14:31:00Z",
  },
  {
    id: 3,
    content:
      "The quadratic equations are algebraic expressions of the form ax² + bx + c = 0, where a ≠ 0. They are very important in mathematics because they allow us to find the values of x that satisfy the equation.\n\nWould you like to start with a specific example?",
    sender: "assistant",
    timestamp: "2024-07-25T14:31:30Z",
  },
  {
    id: 4,
    content: "Can you show me how to solve x² - 5x + 6 = 0?",
    sender: "user",
    timestamp: "2024-07-25T14:32:00Z",
  },
  {
    id: 5,
    content:
      "Perfect example. To solve x² - 5x + 6 = 0, we can use several methods:\n\n**Factorization method:**\n1. We look for two numbers that multiply to 6 and add to -5\n2. These numbers are -2 and -3\n3. Factorize: (x - 2)(x - 3) = 0\n4. Therefore: x = 2 or x = 3\n\nDo you want to show me the quadratic formula?",
    sender: "assistant",
    timestamp: "2024-07-25T14:32:45Z",
  },
];

export default function Chat({ user }) {
  const [selectedConversation, setSelectedConversation] = useState(1);
  const [messages, setMessages] = useState(mockMessages);
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      content: newMessage,
      sender: "user",
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setNewMessage("");
    setIsTyping(true);

    // Simulate AI response
    setTimeout(() => {
      const assistantMessage = {
        id: Date.now() + 1,
        content:
          "This is a simulated response from Owly. In the full version, here it would connect to the AI API to generate personalized responses based on educational context.",
        sender: "assistant",
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setIsTyping(false);
    }, 2000);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const selectedConv = mockConversations.find(
    (c) => c.id === selectedConversation
  );

  return (
    <div className="chat-page-root">
      {/* Conversations Sidebar */}
      <div className="chat-sidebar">
        <div className="chat-sidebar-title">Conversations</div>
        <button className="btn btn-primary btn-sm">New Conversation</button>
        <div className="relative">
          <input
            type="text"
            placeholder="Search conversations..."
            className="chat-input"
          />
        </div>
        <div className="chat-conversation-list">
          {mockConversations.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => setSelectedConversation(conversation.id)}
              className={`chat-conversation-item${
                selectedConversation === conversation.id ? " active" : ""
              }`}
            >
              <div className="chat-conversation-title">
                {conversation.title}
              </div>
              <div className="chat-conversation-meta">
                <span>{formatTime(conversation.timestamp)}</span>
                <span>{conversation.messageCount} mensajes</span>
              </div>
              <div className="chat-conversation-last-message">
                {conversation.lastMessage}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="chat-main">
        {/* Chat Header */}
        <div className="chat-toolbar">
          <div>
            <h3 className="chat-conversation-title">{selectedConv?.title}</h3>
              <p className="chat-conversation-meta">Conversación con Owly</p>
            </div>
          <div className="chat-toolbar-btns">
            <button className="chat-toolbar-btn">
              <Download size={16} />
            </button>
            <button className="btn btn-outline btn-sm">
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="chat-messages">
          {messages.map((message) => (
            <div key={message.id} className="chat-message">
              {/* Avatar */}
              <div
                className={
                  message.sender === "user"
                    ? "chat-message-user"
                    : "chat-message-assistant"
                }
              >
                {message.sender === "user" ? (
                  user && user.username ? (
                    user.username.charAt(0).toUpperCase()
                  ) : (
                    <User size={16} />
                  )
                ) : (
                  <Bot size={16} />
                )}
              </div>
              {/* Message Bubble */}
              <div>
                <div className="chat-message-content">
                  <div style={{ whiteSpace: "pre-line" }}>
                    {message.content}
                  </div>
                </div>
                <span className="chat-message-timestamp">
                  {formatTime(message.timestamp)}
                </span>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="chat-message">
              <div className="chat-message-assistant">
                <Bot size={16} />
              </div>
              <div className="chat-message-content">
                <div className="typing-indicator">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="chat-input-bar">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Escribe tu mensaje..."
            className="chat-input"
            rows={1}
            style={{ minHeight: "40px", maxHeight: "120px" }}
          />
          <button
            onClick={handleSendMessage}
            disabled={!newMessage.trim() || isTyping}
            className="chat-send-btn"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
