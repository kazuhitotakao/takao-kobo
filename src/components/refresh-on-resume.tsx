'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// これより長く裏に回っていたら、戻ったときに表示中のページを取り直す。アプリを少し切り替えただけでは取り直さない
const REFRESH_AFTER_HIDDEN_MS = 30_000;

// ホーム画面から開いたアプリには再読み込みの操作がなく、ほかのアプリから戻っても、前に表示したページをそのまま再開する。
// しばらく裏に回っていたあとに戻ったときは、microCMS で更新した記事が出るよう、表示中のページのデータを取り直す。
// router.refresh はサーバーのデータだけを取り直すので、スクロール位置などはそのまま残り、
// 先読み済みのページや戻る・進む用に覚えているページも捨てて、次に開くときに取り直させる。
// オフラインのときは取り直さず、表示中の内容をそのまま見られるようにする
export function RefreshOnResume() {
  const router = useRouter();

  useEffect(() => {
    let hiddenAt: number | undefined;

    function handleHide() {
      hiddenAt ??= Date.now();
    }

    // 画面に戻ったときと、ブラウザがページごと保存していた状態（bfcache）から戻ったときの両方で呼ばれるが、
    // 先に呼ばれたほうで hiddenAt を消すので、取り直すのは1回だけになる
    function handleResume() {
      if (hiddenAt === undefined) return;
      const hiddenFor = Date.now() - hiddenAt;
      hiddenAt = undefined;
      if (hiddenFor >= REFRESH_AFTER_HIDDEN_MS && navigator.onLine) {
        router.refresh();
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        handleHide();
      } else {
        handleResume();
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (event.persisted) handleResume();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleHide);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleHide);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [router]);

  return null;
}
