from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit, disconnect

app = Flask(__name__)
CORS(app)

app.config['SECRET_KEY'] = 'secret!'
socketio = SocketIO(app, cors_allowed_origins="*")

# Store active connections by role
active_connections = {
    "admin": set(),
    "worker": set()
}

# === WebSocket Events ===
@socketio.on('connect')
def handle_connect():
    print(f"✅ Client connected: {request.sid}")
    emit('status', {'status': 'connected', 'sid': request.sid})

@socketio.on('register')
def handle_register(data):
    role = data.get("role")
    if role in active_connections:
        active_connections[role].add(request.sid)
        print(f"🔗 Registered as {role}: {request.sid}")
        emit('status', {'status': f'{role} registered'})
    else:
        print(f"⚠️ Invalid role attempted: {role}")
        emit('status', {'status': 'invalid role'})

@socketio.on('disconnect')
def handle_disconnect():
    for role in active_connections:
        if request.sid in active_connections[role]:
            active_connections[role].remove(request.sid)
            print(f"❌ Disconnected {role}: {request.sid}")
            break
    print(f"🔌 Client disconnected: {request.sid}")


# === Broadcast Alerts ===
@app.route("/broadcast", methods=["POST"])
def broadcast_alert():
    data = request.get_json()

    message = {
        "type": data.get("type", "alert"),
        "message": data.get("message", "No message provided"),
        "timestamp": data.get("timestamp")
    }

    target_role = data.get("target_role")  # Optional: "worker", "admin", or None for all

    if target_role and target_role in active_connections:
        for sid in list(active_connections[target_role]):
            socketio.emit('alert', message, to=sid)
        print(f"📢 Sent to {target_role}: {message}")
    else:
        socketio.emit('alert', message)
        print(f"📢 Broadcasted to ALL: {message}")

    return jsonify({"status": "Broadcast sent", "sent_to": target_role or "all"})


if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5001, debug=True)
