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

    // LOAD OLD MESSAGES AND CONNECT SOCKET
    useEffect(() => {
        let active = true;

        const initializeChat = async () => {
            try {
                setError("");

                // Load previous messages from MongoDB.
                const result = await getMessages(bookingId);

                if (!active) return;

                setMessages(result.data || []);

                // Connect Socket.IO.
                const socket = connectChatSocket();

                socketRef.current = socket;

                socket.on("connect", () => {
                    if (!active) return;

                    setConnected(true);

                    // Join the booking-specific room.
                    socket.emit(
                        "joinBooking",
                        bookingId,
                        (response) => {
                            if (!response?.success) {
                                setError(
                                    response?.message ||
                                    "Could not join chat"
                                );
                            }
                        }
                    );
                });

                socket.on("disconnect", () => {
                    setConnected(false);
                });

                socket.on("connect_error", (err) => {
                    setConnected(false);
                    setError(err.message);
                });

                // Receive new messages instantly.
                socket.on("newMessage", (message) => {
                    setMessages((previousMessages) => {
                        const alreadyExists = previousMessages.some(
                            (item) => item._id === message._id
                        );

                        if (alreadyExists) {
                            return previousMessages;
                        }

                        return [...previousMessages, message];
                    });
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
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, [bookingId]);

    // AUTO SCROLL TO LATEST MESSAGE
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
            setError("Not connected to chat. Please wait.");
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
            (response) => {
                setSending(false);

                if (!response?.success) {
                    setError(
                        response?.message || "Message could not be sent"
                    );
                    return;
                }

                setText("");
            }
        );
    };

    return (
        <section className="booking-chat">

            <header className="booking-chat-header">
                <h3>Chat about this booking</h3>

                <span>
                    {connected ? "🟢 Connected" : "🔴 Connecting..."}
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

                {messages.map((message) => {
                    const senderId =
                        message.sender?._id || message.sender;

                    const isMine =
                        String(senderId) === String(currentUserId);

                    return (
                        <div
                            key={message._id}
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
                    onChange={(event) => setText(event.target.value)}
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