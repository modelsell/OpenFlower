import { createClient } from 'redis';

async function main() {
  const host = process.env.REDIS_HOST;
  const port = process.env.REDIS_PORT ? Number(process.env.REDIS_PORT) : undefined;
  const username = process.env.REDIS_USERNAME || process.env.REDIS_USER;
  const password = process.env.REDIS_PASSWORD;
  if (!host || !port) return;
  const client = createClient({ socket: { host, port }, username, password });
  await client.connect();
  try {
    const rooms = await client.sMembers('set:canvas:rooms');
    for (const room of rooms) {
      try {
        const v2 = await client.get(`key:canvas:${room}:snapshot:v2`);
        const v1 = await client.get(`key:canvas:${room}:state`);
        if (!v2 && typeof v1 === 'string') {
          await client.set(`key:canvas:${room}:snapshot:v2`, v1);
          await client.hSet(`hash:canvas:${room}:meta`, { last_stream_id: '0-0', updated_at: String(Date.now()) });
        }
      } catch {}
    }
  } catch {}
  try {
    await client.disconnect();
  } catch {}
}

main().catch(() => {});
