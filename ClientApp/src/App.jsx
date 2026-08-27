import { useEffect, useState } from "react";
import * as signalR from "@microsoft/signalr";
import "./App.css";

const MAX_MESSAGES = 50;

function formatTime(sentAt) {
    return new Intl.DateTimeFormat("sv-SE", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    }).format(new Date(sentAt));
}

function App() {
    const [connection, setConnection] = useState(null);
    const [status, setStatus] = useState("Ansluter...");

    const [user, setUser] = useState("");
    const [role, setRole] = useState("Student");
    const [message, setMessage] = useState("");

    const [messages, setMessages] = useState([]);
    const [announcements, setAnnouncements] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        const newConnection = new signalR.HubConnectionBuilder()
            .withUrl("https://localhost:7073/chatHub")
            .withAutomaticReconnect()
            .build();

        newConnection.on(
            "ReceiveMessage",
            (receivedUser, receivedRole, receivedMessage, sentAt) => {
                setMessages((currentMessages) =>
                    [
                        ...currentMessages,
                        {
                            user: receivedUser,
                            role: receivedRole,
                            message: receivedMessage,
                            sentAt,
                        },
                    ].slice(-MAX_MESSAGES),
                );
            },
        );

        newConnection.on(
            "ReceiveAnnouncement",
            (receivedUser, receivedMessage, sentAt) => {
                setAnnouncements((currentAnnouncements) =>
                    [
                        ...currentAnnouncements,
                        {
                            user: receivedUser,
                            message: receivedMessage,
                            sentAt,
                        },
                    ].slice(-MAX_MESSAGES),
                );
            },
        );

        newConnection.onreconnecting(() => {
            setStatus("Återansluter...");
            setConnection(null);
        });

        newConnection.onreconnected(() => {
            setStatus("Ansluten");
            setConnection(newConnection);
        });

        newConnection.onclose(() => {
            setStatus("Frånkopplad");
            setConnection(null);
        });

        newConnection
            .start()
            .then(() => {
                setConnection(newConnection);
                setStatus("Ansluten");
            })
            .catch((connectionError) => {
                console.error(connectionError);
                setStatus("Kunde inte ansluta");
            });

        return () => {
            newConnection.stop();
        };
    }, []);

    async function sendMessage(event) {
        event.preventDefault();
        setError("");

        const trimmedUser = user.trim();
        const trimmedMessage = message.trim();

        if (!trimmedUser) {
            setError("Du måste ange ett namn.");
            return;
        }

        if (!trimmedMessage) {
            setError("Meddelandet får inte vara tomt.");
            return;
        }

        if (!connection) {
            setError("Chatten är inte ansluten.");
            return;
        }

        try {
            await connection.invoke(
                "SendMessage",
                trimmedUser,
                role,
                trimmedMessage,
            );

            setMessage("");
        } catch (sendError) {
            console.error(sendError);
            setError("Meddelandet kunde inte skickas.");
        }
    }

    async function sendAnnouncement() {
        setError("");

        const trimmedUser = user.trim();
        const trimmedMessage = message.trim();

        if (role !== "Teacher") {
            setError("Endast lärare får publicera anslag.");
            return;
        }

        if (!trimmedUser || !trimmedMessage) {
            setError("Namn och meddelande måste anges.");
            return;
        }

        if (!connection) {
            setError("Chatten är inte ansluten.");
            return;
        }

        try {
            await connection.invoke(
                "SendAnnouncement",
                trimmedUser,
                role,
                trimmedMessage,
            );

            setMessage("");
        } catch (sendError) {
            console.error(sendError);
            setError("Anslaget kunde inte publiceras.");
        }
    }

    return (
        <main className="chat">
            <h1>Kurschatt</h1>
            <p className="status">Status: {status}</p>

            <section className="identity">
                <label>
                    Namn
                    <input
                        value={user}
                        onChange={(event) => setUser(event.target.value)}
                        placeholder="Ditt namn"
                        maxLength={40}
                    />
                </label>

                <label>
                    Roll
                    <select
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                    >
                        <option value="Student">Student</option>
                        <option value="Teacher">Lärare</option>
                    </select>
                </label>
            </section>

            <section className="announcements">
                <h2>Anslag</h2>

                {announcements.length === 0 && (
                    <p>Inga anslag har publicerats.</p>
                )}

                <ul>
                    {announcements.map((item, index) => (
                        <li key={index}>
                            <time dateTime={item.sentAt}>
                                {formatTime(item.sentAt)}
                            </time>{" "}
                            <strong>{item.user} (lärare):</strong>{" "}
                            {item.message}
                        </li>
                    ))}
                </ul>
            </section>

            <section>
                <h2>Diskussion</h2>

                {messages.length === 0 && (
                    <p>Inga meddelanden ännu.</p>
                )}

                <ul className="message-list">
                    {messages.map((item, index) => (
                        <li key={index}>
                            <time dateTime={item.sentAt}>
                                {formatTime(item.sentAt)}
                            </time>{" "}
                            <strong>
                                {item.user} ({item.role}):
                            </strong>{" "}
                            {item.message}
                        </li>
                    ))}
                </ul>
            </section>

            <form onSubmit={sendMessage}>
                <label>
                    Meddelande
                    <input
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder="Skriv ett meddelande"
                        maxLength={500}
                    />
                </label>

                <div className="buttons">
                    <button type="submit" disabled={!connection}>
                        Skicka till chatten
                    </button>

                    {role === "Teacher" && (
                        <button
                            type="button"
                            onClick={sendAnnouncement}
                            disabled={!connection}
                        >
                            Publicera som anslag
                        </button>
                    )}
                </div>
            </form>

            {error && <p className="error">{error}</p>}
        </main>
    );
}

export default App;
