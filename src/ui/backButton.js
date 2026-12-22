const SETTLE_MS = 400;

export function attachBackButton({ canGoBack, goBack, page = window, past = history }) {
  let timer = 0;
  let leaving = false;
  let returning = false;
  const isInside = () => Boolean(past.state?.inside);

  function settle() {
    clearTimeout(timer);
    if (leaving || returning) return;
    if (canGoBack()) {
      if (!isInside()) past.pushState({ inside: true }, '');
    } else if (isInside()) {
      timer = setTimeout(() => {
        if (canGoBack() || !isInside()) return;
        leaving = true;
        past.back();
      }, SETTLE_MS);
    }
  }

  function onMove() {
    if (isInside() || leaving) {
      leaving = false;
      returning = false;
      settle();
      return;
    }
    if (!canGoBack()) return;
    clearTimeout(timer);
    returning = true;
    timer = setTimeout(() => { returning = false; settle(); }, SETTLE_MS);
    past.forward();
    goBack();
  }

  page.addEventListener('popstate', onMove);
  settle();
  return {
    settle,
    destroy() {
      clearTimeout(timer);
      page.removeEventListener('popstate', onMove);
    },
  };
}
