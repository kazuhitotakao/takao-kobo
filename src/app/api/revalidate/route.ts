import { createHmac, timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import type { NextRequest } from 'next/server';
import { BLOG_CACHE_TAG } from '@/lib/blog';
import { WORKS_CACHE_TAG } from '@/lib/works';

// microCMS の Webhook（カスタム通知）の受け口。コンテンツの公開・更新・公開終了・削除のたびに呼ばれ、
// その API のキャッシュを破棄して、次のアクセスで最新の内容から作り直させる。
// POST先URLは /api/revalidate、シークレット値は MICROCMS_WEBHOOK_SECRET と同じ値にする（設定はコンテンツ更新ガイドを参照）
const targets = {
  blogs: { tag: BLOG_CACHE_TAG, path: '/blog' },
  works: { tag: WORKS_CACHE_TAG, path: '/works' },
} as const;

export async function POST(request: NextRequest) {
  const secret = process.env.MICROCMS_WEBHOOK_SECRET;
  const body = await request.text();
  if (!secret || !isValidSignature(body, request.headers.get('x-microcms-signature'), secret)) {
    return new Response('Invalid signature', { status: 401 });
  }

  const api = readApi(body);
  if (api !== 'blogs' && api !== 'works') {
    return new Response('Invalid parameters', { status: 400 });
  }

  const { tag, path } = targets[api];
  // 古い内容を返さず、更新直後のアクセスでも最新の内容で作り直す。待たされるのは更新後の最初の1回だけ
  revalidateTag(tag, { expire: 0 });
  // デプロイ後に追加した記事・作品の詳細ページは、Vercel では時間による作り直しが効かず、
  // 次のデプロイまで初回に作った内容のまま残る。タグだけに頼らず、一覧と詳細のページそのものも破棄する
  revalidatePath(path, 'layout');

  return Response.json({ revalidated: true });
}

// microCMS はリクエストボディをシークレット値で HMAC-SHA256 にかけた16進数を x-microcms-signature に付けて送る
function isValidSignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature) {
    return false;
  }
  const expected = Buffer.from(createHmac('sha256', secret).update(body).digest('hex'));
  const received = Buffer.from(signature);
  // timingSafeEqual は長さが違うとエラーになるので、先に長さを比べる
  return expected.length === received.length && timingSafeEqual(expected, received);
}

function readApi(body: string): unknown {
  try {
    return (JSON.parse(body) as { api?: unknown }).api;
  } catch {
    return undefined;
  }
}
