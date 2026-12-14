import {
    useEffect,
    useRef,
    useState
} from "react";

import {
    getMessages,
    connectChatSocket
} from "../services/chatService";

export default function BookingChat({
    bookingId,
    currentUserId,
    onClose
}) {
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);
    const [connected, setConnected] = useState(false);

    const bottomRef = useRef(null);
    const socketRef = useRef(null);

    // ADD MESSAGE WITHOUT DUPLICATES
    const addMessage = (message) => {
        if (!message) return;

        setMessages((previous) => {
            const exists = previous.some(
                (item) => String(item._id) === String(message._id)
            );

            if (exists) return previous;

            return [...previous, message];
        });
    };

    // LOAD MESSAGES
    const loadMessages = async () => {
        const result = await getMessages(bookingId);

        const loadedMessages = Array.isArray(result)
            ? result
            : result?.data || [];

        setMessages(loadedMessages);
    };

    // CONNECT CHAT
    useEffect(() => {
        let active = true;

        const initializeChat = async () => {
            try {
                setError("");
                setConnected(false);

                await loadMessages();

                if (!active) return;

                const socket = connectChatSocket();

                socketRef.current = socket;

                socket.on("connect", () => {
                    if (!active) return;

                    setConnected(true);
                    setError("");

                    socket.emit(
                        "joinBooking",
                        bookingId,
                        (response) => {
                            if (!active) return;

                            if (!response?.success) {
                                setError(
                                    response?.message ||
                                    "Could not join booking chat"
                                );
                            }
                        }
                    );
                });

                socket.on("disconnect", () => {
                    if (active) setConnected(false);
                });

                socket.on("connect_error", (err) => {
                    if (!active) return;

                    setConnected(false);
                    setError(err.message || "Chat connection failed");
                });

                // RECEIVE NEW MESSAGES
                socket.on("newMessage", (message) => {
                    if (active) {
                        addMessage(message);
                    }
                });

            } catch (err) {
                if (active) {
                    setError(err.message);
                }
            }
        };

        initializeChat();

        return () => {
            active = false;

            if (socketRef.current) {
                socketRef.current.removeAllListeners();
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, [bookingId]);

    // AUTO SCROLL
    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // SEND MESSAGE
    const handleSend = (event) => {
        event.preventDefault();

        const trimmedText = text.trim();
        const socket = socketRef.current;

        if (!trimmedText || sending) return;

        if (!socket || !socket.connected) {
            setError("Chat is not connected. Please wait.");
            return;
        }

        setSending(true);
        setError("");

        socket.emit(
            "sendMessage",
            {
                bookingId,
                text: trimmedText
            },
            async (response) => {
                setSending(false);

                if (!response?.success) {
                    setError(
                        response?.message || "Message could not be sent"
                    );
                    return;
                }

                setText("");

                try {
                    // If backend returns the saved message, add it.
                    if (response.message) {
                        addMessage(response.message);
                    } else {
                        // Otherwise fetch the saved messages from MongoDB.
                        await loadMessages();
                    }
                } catch (err) {
                    setError(
                        "Message sent, but could not refresh chat."
                    );
                }
            }
        );
    };

    return (
        <section className="booking-chat">

            <header className="booking-chat-header">
                <h3>Chat about this booking</h3>

                <span>
                    {connected
                        ? "🟢 Connected"
                        : "🔴 Connecting..."}
                </span>

                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                )}
            </header>

            {error && (
                <p role="alert" className="chat-error">
                    {error}
                </p>
            )}

            <div className="booking-chat-messages">

                {messages.length === 0 && !error && (
                    <p>No messages yet. Send the first message.</p>
                )}

                {messages.map((message, index) => {
                    const senderId =
                        message.sender?._id || message.sender;

                    const isMine =
                        String(senderId) === String(currentUserId);

                    return (
                        <div
                            key={message._id || index}
                            className={`chat-message ${
                                isMine ? "mine" : "theirs"
                            }`}
                        >
                            <strong>
                                {isMine
                                    ? "You"
                                    : message.sender?.name || "User"}
                            </strong>

                            <p>{message.text}</p>

                            <small>
                                {message.createdAt
                                    ? new Date(
                                        message.createdAt
                                    ).toLocaleString()
                                    : ""}
                            </small>
                        </div>
                    );
                })}

                <div ref={bottomRef} />

            </div>

            <form
                onSubmit={handleSend}
                className="booking-chat-form"
            >
                <input
                    value={text}
                    onChange={(event) =>
                        setText(event.target.value)
                    }
                    placeholder="Type a message..."
                    maxLength={2000}
                    aria-label="Message"
                />

                <button
                    type="submit"
                    disabled={
                        sending ||
                        !text.trim() ||
                        !connected
                    }
                >
                    {sending ? "Sending..." : "Send"}
                </button>
            </form>

        </section>
    );
}