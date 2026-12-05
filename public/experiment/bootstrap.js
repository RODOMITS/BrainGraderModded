(() => {
  'use strict';

  const telegram = window.Telegram?.WebApp;
  const view = document.querySelector('#view');

  function showMessage(message) {
    const notice = document.createElement('div');
    notice.className = 'empty';
    notice.textContent = message;
    view.replaceChildren(notice);
    telegram?.ready();
  }

  function loadScript(source) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = source;
      script.onload = resolve;
      script.onerror = reject;
      document.body.append(script);
    });
  }

  async function start() {
    if (!telegram?.initData) {
      showMessage('Открой тестовую версию кнопкой в боте Telegram.');
      return;
    }
    const response = await fetch('/api/experiment/access', {
      headers: {Authorization: 'tma ' + telegram.initData},
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      showMessage(error.message || 'Не удалось открыть тестовую версию.');
      return;
    }
    for (const script of document.querySelectorAll('[data-experiment-script]')) {
      await loadScript(script.dataset.experimentScript);
      script.remove();
    }
  }

  start().catch(() => showMessage('Не удалось загрузить тестовую версию. Попробуй открыть её снова.'));
})();
