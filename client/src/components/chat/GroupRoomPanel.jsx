import { useEffect, useState } from "react";
import { socket } from "../../socket/socket";

function GroupRoomPanel() {
  const [roomId, setRoomId] = useState("demo-group");
  const [joinedRoom, setJoinedRoom] = useState("");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    const handleJoined = ({ roomId, message }) => {
      setJoinedRoom(roomId);
      setStatus(message);
    };

    const handleLeft = ({ message }) => {
      setJoinedRoom("");
      setStatus(message);
    };

    const handleUserJoined = ({ fullName, roomId }) => {
      setStatus(`${fullName} joined ${roomId}`);
    };

    const handleUserLeft = ({ fullName, roomId }) => {
      setStatus(`${fullName} left ${roomId}`);
    };

    const handleReceive = (message) => {
      setMessages((prev) => [...prev, message]);
    };

    socket.on("joined_group", handleJoined);
    socket.on("left_group", handleLeft);
    socket.on("user_joined_group", handleUserJoined);
    socket.on("user_left_group", handleUserLeft);
    socket.on("receive_group_message", handleReceive);

    return () => {
      socket.off("joined_group", handleJoined);
      socket.off("left_group", handleLeft);
      socket.off("user_joined_group", handleUserJoined);
      socket.off("user_left_group", handleUserLeft);
      socket.off("receive_group_message", handleReceive);
    };
  }, []);

  function handleJoin() {
    if (!roomId.trim()) return;
    socket.emit("join_group", { roomId: roomId.trim() });
  }

  function handleLeave() {
    if (!joinedRoom) return;
    socket.emit("leave_group", { roomId: joinedRoom });
  }

  function handleSend(e) {
    e.preventDefault();
    if (!joinedRoom || !text.trim()) return;

    socket.emit("group_message", {
      roomId: joinedRoom,
      text: text.trim(),
    });

    setText("");
  }

  return (
    <section style={{ marginTop: "24px", borderTop: "1px solid #ddd", paddingTop: "16px" }}>
      <h3>Group Room (Phase 17)</h3>

      <div>
        <input
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          placeholder="Room id (e.g. demo-group)"
        />
        <button type="button" onClick={handleJoin}>
          Join room
        </button>
        <button type="button" onClick={handleLeave} disabled={!joinedRoom}>
          Leave room
        </button>
      </div>

      <p>
        Current room: <strong>{joinedRoom || "none"}</strong>
      </p>
      {status && <p>{status}</p>}

      <div>
        {messages
          .filter((msg) => !joinedRoom || msg.roomId === joinedRoom)
          .map((msg, index) => (
            <p key={`${msg.createdAt}-${index}`}>
              <strong>{msg.senderName}:</strong> {msg.text}
            </p>
          ))}
      </div>

      <form onSubmit={handleSend}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Group message..."
          disabled={!joinedRoom}
        />
        <button type="submit" disabled={!joinedRoom}>
          Send to room
        </button>
      </form>
    </section>
  );
}

export default GroupRoomPanel;