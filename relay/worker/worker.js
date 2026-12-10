// Rakugaki online relay — Cloudflare Worker + Durable Object (Hibernation API).
// One Durable Object per room code; forwards every message between the two
// players in that room. Host-authoritative game logic stays in the client;
// this only relays bytes. Works on every network (plain outbound WSS, no NAT/TURN).
//
// Se entra por varios dominios (workers.dev, pages.dev y un dominio propio) pero
// todos caen en esta misma Durable Object, asi que da igual por cual entre cada jugador.
export class Room {
  constructor(state, env) {
    this.state = state;
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    // Hibernation-compatible accept (required for free SQLite-backed DOs).
    this.state.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, message) {
    // Marca la conexion como "jugador de verdad" en cuanto dice algo. Los sondeos de
    // alcance del cliente abren y cierran sin hablar, y no deben avisar de su salida.
    try { if (!ws.deserializeAttachment()) ws.serializeAttachment({ j: 1 }); } catch (e) {}
    for (const s of this.state.getWebSockets()) {
      if (s !== ws) { try { s.send(message); } catch (e) {} }
    }
  }
  #leave(ws) {
    // Solo se anuncia la salida de quien llego a participar: si no, cerrar una conexion
    // de sondeo tumbaba la partida buena del otro extremo.
    let joined = false;
    try { joined = !!ws.deserializeAttachment(); } catch (e) {}
    if (!joined) return;
    for (const s of this.state.getWebSockets()) {
      if (s !== ws) { try { s.send(JSON.stringify({ t: "bye" })); } catch (e) {} }
    }
  }
  webSocketClose(ws) { this.#leave(ws); }
  webSocketError(ws) { this.#leave(ws); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/room\/([A-Za-z0-9_-]{1,64})$/);
    if (m) {
      const id = env.ROOMS.idFromName(m[1]);
      return env.ROOMS.get(id).fetch(request);
    }
    return new Response("rakugaki relay ok", { status: 200 });
  },
};
