import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { pathToFileURL } from 'node:url';
import { findMenu } from './menu.ts';
import { createOrder, OrderValidationError } from './orders.ts';

const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

function setCorsHeaders(response: ServerResponse): void {
  for (const [header, value] of Object.entries(CORS_HEADERS)) {
    response.setHeader(header, value);
  }
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  setCorsHeaders(response);
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  request.setEncoding('utf8');
  const chunks: string[] = [];
  for await (const chunk of request) chunks.push(String(chunk));
  return JSON.parse(chunks.join('')) as unknown;
}

function parseRequestTarget(rawUrl: string): { pathname: string; searchParams: URLSearchParams } {
  const queryIndex = rawUrl.indexOf('?');
  const pathname = queryIndex === -1 ? rawUrl : rawUrl.slice(0, queryIndex);
  const queryString = queryIndex === -1 ? '' : rawUrl.slice(queryIndex + 1);
  return { pathname, searchParams: new URLSearchParams(queryString) };
}

function handleMenuRequest(method: string | undefined, searchParams: URLSearchParams, response: ServerResponse): void {
  if (method !== 'GET') {
    response.setHeader('allow', 'GET, OPTIONS');
    sendJson(response, 405, { error: 'Endpoint chỉ hỗ trợ phương thức GET.' });
    return;
  }

  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  sendJson(response, 200, { items: findMenu(query, category) });
}

async function handleOrderRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST, OPTIONS');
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
}

export const server = createServer(async (request, response) => {
  const { pathname, searchParams } = parseRequestTarget(request.url ?? '/');

  if (request.method === 'OPTIONS' && (pathname === '/api/menu' || pathname === '/api/orders')) {
    setCorsHeaders(response);
    response.writeHead(204);
    response.end();
    return;
  }

  if (pathname === '/api/menu') {
    handleMenuRequest(request.method, searchParams, response);
    return;
  }

  if (pathname === '/api/orders') {
    await handleOrderRequest(request, response);
    return;
  }

  sendJson(response, 404, { error: 'Không tìm thấy endpoint.' });
});

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, () => {
    console.log(`VIC Mini Drinks API đang chạy tại http://localhost:${port}`);
  });
}
