/**
 * @fileoverview 服务端入口，创建 HTTP 静态文件服务器和 WebSocket 游戏服务。
 */

import { WebSocketServer, WebSocket } from 'ws';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { Room } from './Room';
import { MessageType, CharacterType } from '../shared/types';

const PORT = 3000;
const rooms = new Map<string, Room>();

/**
 * 生成唯一的 4 位房间码（大写字母 + 数字，排除易混淆字符）。
 * @returns 4 位房间码字符串。
 */
function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * 生成随机玩家 ID。
 * @returns 8 位随机字符串。
 */
function generatePlayerId(): string {
  return Math.random().toString(36).substring(2, 10);
}

const server = http.createServer((req, res) => {
  let filePath: string;
  const url = req.url || '/';

  if (url === '/' || url === '/index.html') {
    filePath = path.join(__dirname, 'index.html');
  } else if (url === '/client.js') {
    filePath = path.join(__dirname, 'client.js');
  } else {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath);
  const contentType = ext === '.html' ? 'text/html' : 'application/javascript';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading file');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

const VALID_CHARACTERS = new Set(Object.values(CharacterType));

wss.on('connection', (ws: WebSocket) => {
  const playerId = generatePlayerId();
  let currentRoom: Room | null = null;

  ws.on('message', (data: Buffer) => {
    let msg: any;
    try {
      msg = JSON.parse(data.toString());
    } catch {
      return;
    }

    switch (msg.type) {
      case MessageType.CREATE_ROOM: {
        let code: string;
        do {
          code = generateRoomCode();
        } while (rooms.has(code));

        const room = new Room(code, playerId);
        rooms.set(code, room);
        room.addPlayer(playerId, msg.payload.name || 'Player', ws);
        currentRoom = room;
        ws.send(JSON.stringify({
          type: MessageType.ROOM_CREATED,
          payload: { code, playerId },
        }));
        break;
      }

      case MessageType.JOIN_ROOM: {
        const code = (msg.payload.code || '').toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({ type: MessageType.ERROR, payload: { message: 'Room not found' } }));
          return;
        }
        if (room.started) {
          ws.send(JSON.stringify({ type: MessageType.ERROR, payload: { message: 'Game already started' } }));
          return;
        }
        if (!room.addPlayer(playerId, msg.payload.name || 'Player', ws)) {
          ws.send(JSON.stringify({ type: MessageType.ERROR, payload: { message: 'Room is full' } }));
          return;
        }
        currentRoom = room;
        ws.send(JSON.stringify({
          type: MessageType.ROOM_JOINED,
          payload: { playerId },
        }));
        room.broadcastRoomInfo();
        break;
      }

      case MessageType.SELECT_CHARACTER: {
        if (currentRoom && msg.payload.characterType &&
          VALID_CHARACTERS.has(msg.payload.characterType)) {
          currentRoom.handleSelectCharacter(playerId, msg.payload.characterType);
        }
        break;
      }

      case MessageType.START_GAME: {
        if (currentRoom && playerId === currentRoom.hostId) {
          currentRoom.startGame();
        }
        break;
      }

      case MessageType.ADD_BOT: {
        if (currentRoom && playerId === currentRoom.hostId) {
          if (!currentRoom.addBot()) {
            ws.send(JSON.stringify({ type: MessageType.ERROR, payload: { message: 'Cannot add bot (room full or started)' } }));
          }
        }
        break;
      }

      case MessageType.INPUT: {
        if (currentRoom) {
          currentRoom.handleInput(playerId, msg.payload);
        }
        break;
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      const empty = currentRoom.removePlayer(playerId);
      if (empty) {
        currentRoom.destroy();
        rooms.delete(currentRoom.code);
      }
      currentRoom = null;
    }
  });
});

server.listen(PORT, () => {
  console.log(`Stick Fight server running on http://localhost:${PORT}`);
});
