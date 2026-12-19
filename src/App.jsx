
import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [chats, setChats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ai-chats")) || [];
    } catch {
      return [];
    }
  });

  const [activeId, setActiveId] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ai-chats")) || [];
      return saved[0]?.id || null;
    } catch {
      return null;
    }
  });

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const activeChat = chats.find(chat => chat.id === activeId);

  useEffect(() => {
    localStorage.setItem("ai-chats", JSON.stringify(chats));
  }, [chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages, loading]);

  const newChat = () => {
    setActiveId(null);
    setQuestion("");
  };

  const deleteChat = (id) => {
    const updated = chats.filter(chat => chat.id !== id);
    setChats(updated);

    if (activeId === id) {
      setActiveId(updated[0]?.id || null);
    }
  };

  const askQuestion = async () => {
    if (!question.trim() || loading) return;

    const userQuestion = question.trim();
    const chatId = activeId || Date.now().toString();

    setQuestion("");
    setLoading(true);
    setActiveId(chatId);

    const userMessage = {
      role: "user",
      content: userQuestion
    };

    setChats(prev => {
      const exists = prev.find(chat => chat.id === chatId);

      if (exists) {
        return prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [...chat.messages, userMessage],
                updatedAt: Date.now()
              }
            : chat
        );
      }

      return [
        {
          id: chatId,
          title: userQuestion.slice(0, 30),
          messages: [userMessage],
          updatedAt: Date.now()
        },
        ...prev
      ];
    });

    try {
      const response = await fetch(
        "https://backend-lovat-nine-88.vercel.app/api/ask",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            question: userQuestion
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Request failed");
      }

      setChats(prev =>
        prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    content: data.answer
                  }
                ]
              }
            : chat
        )
      );

    } catch (error) {
      setChats(prev =>
        prev.map(chat =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  {
                    role: "assistant",
                    content: "Something went wrong. Please try again."
                  }
                ]
              }
            : chat
        )
      );

      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">

        <h2>My AI</h2>

        <button className="new-chat" onClick={newChat}>
          + New Chat
        </button>

        <p className="history-heading">Recent Chats</p>

        <div className="history-list">
          {chats.map(chat => (
            <div
              className={`history-item ${
                activeId === chat.id ? "active" : ""
              }`}
              key={chat.id}
            >
              <button
                className="history-title"
                onClick={() => setActiveId(chat.id)}
              >
                {chat.title}
              </button>

              <button
                className="delete-chat"
                onClick={() => deleteChat(chat.id)}
                title="Delete chat"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          React AI Assistant
        </div>

      </aside>

      {/* Main Chat Area */}
      <main className="main">

        <header className="topbar">
          <h3>AI Assistant</h3>
        </header>

        <section className="messages">

          {!activeChat || activeChat.messages.length === 0 ? (
            <div className="welcome">
              <h1>How can I help you today?</h1>
              <p>Ask me anything.</p>
            </div>
          ) : (
            activeChat.messages.map((msg, index) => (
              <div
                key={index}
                className={`message-row ${msg.role}`}
              >
                <div className="avatar">
                  {msg.role === "user" ? "You" : "AI"}
                </div>

                <div className="message-content">
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="thinking">
              AI is thinking...
            </div>
          )}

          <div ref={bottomRef} />

        </section>

        {/* Input Area */}
        <div className="input-area">

          <div className="input-box">

            <textarea
              placeholder="Message AI..."
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  askQuestion();
                }
              }}
              rows={1}
            />

            <button
              onClick={askQuestion}
              disabled={loading || !question.trim()}
            >
              ↑
            </button>

          </div>

          <p>AI can make mistakes. Check important information.</p>

        </div>

      </main>
    </div>
  );
}

export default App;
