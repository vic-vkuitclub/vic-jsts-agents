import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createOrder, OrderValidationError } from './orders.ts';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  request.setEncoding('utf8');
  const chunks: string[] = [];
  for await (const chunk of request) chunks.push(String(chunk));
  return JSON.parse(chunks.join('')) as unknown;
}

export const server = createServer(async (request, response) => {
  const pathname = (request.url ?? '/').split('?')[0];
  if (pathname !== '/api/orders') {
    sendJson(response, 404, { error: 'Không tìm thấy endpoint.' });
    return;
  }

  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST');
    sendJson(response, 405, { error: 'Endpoint chỉ hỗ trợ phương thức POST.' });
    return;
  }

  try {
    const receipt = createOrder(await readJson(request));
    sendJson(response, 201, receipt);
  } catch (error) {
    if (error instanceof SyntaxError) {
      sendJson(response, 400, { error: 'JSON trong request không hợp lệ.' });
      return;
    }
    if (error instanceof OrderValidationError) {
      sendJson(response, 400, { error: error.message });
      return;
    }
    sendJson(response, 500, { error: 'Đã xảy ra lỗi khi tạo đơn hàng.' });
  }
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => {
    console.log(`Order API đang chạy tại http://localhost:${port}`);
  });
}
