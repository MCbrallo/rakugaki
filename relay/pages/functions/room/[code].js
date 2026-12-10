// Segunda puerta de entrada al relay, en un dominio distinto de *.workers.dev
// (hay redes corporativas que bloquean ese dominio entero por DNS).
// No duplica la logica: reenvia a la misma Durable Object.
export async function onRequest(context) {
  const { request, env, params } = context;
  const code = String(params.code || '');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(code)) return new Response('bad room', { status: 400 });
  if (request.headers.get('Upgrade') !== 'websocket') {
    return new Response('rakugaki relay (pages) ok', { status: 200 });
  }
  const id = env.ROOMS.idFromName(code);
  return env.ROOMS.get(id).fetch(request);
}
