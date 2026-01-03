const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const wss = new WebSocket.Server({ port: 8080 });

console.log(">> Triangle Mesh Server: LISTENING on 8080");

let clients = {};

wss.on('connection', function connection(ws) {
  // 1. Assign ID
  ws.id = uuidv4();
  clients[ws.id] = ws;
  console.log(`>> New Peer Joined: ${ws.id}`);

  // 2. Tell the new peer who THEY are
  sendTo(ws, { type: "login", myId: ws.id });

  // 3. Handle messages
  ws.on('message', function incoming(message) {
    let data;
    try {
        data = JSON.parse(message);
    } catch (e) { return; }

    // Routing Logic
    switch(data.type) {
        case "ready":
             console.log(`[Server] ${ws.id.substring(0,4)} is READY. Broadcasting...`);
             wss.clients.forEach(function each(client) {
                 if (client !== ws && client.readyState === WebSocket.OPEN) {
                     sendTo(client, { type: "new-peer", peerId: ws.id });
                 }
             });
             break;
             
        case "offer":
            console.log(`[Server] OFFER: ${ws.id.substring(0,4)} -> ${data.target ? data.target.substring(0,4) : '?'}`);
            if (data.target && clients[data.target]) {
                data.sender = ws.id;
                sendTo(clients[data.target], data);
            }
            break;

        case "answer":
            console.log(`[Server] ANSWER: ${ws.id.substring(0,4)} -> ${data.target ? data.target.substring(0,4) : '?'}`);
             if (data.target && clients[data.target]) {
                data.sender = ws.id;
                sendTo(clients[data.target], data);
            }
            break;
            
        case "candidate":
             if (data.target && clients[data.target]) {
                data.sender = ws.id;
                sendTo(clients[data.target], data);
            }
            break;
    }
  }); // <--- This was the missing bracket/parenthesis

  // 4. Cleanup when they leave
  ws.on('close', () => {
      console.log(`>> Peer Gone: ${ws.id}`);
      delete clients[ws.id];
  });
});

function sendTo(ws, msg) {
    if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
    }
}