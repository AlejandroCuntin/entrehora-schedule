export function createPersistence({ getData, write, onStatus }) {
  let timer;
  let revision = 0;
  let savedRevision = 0;
  let pending = null;

  function flush() {
    clearTimeout(timer);
    timer = null;
    if (pending) return pending;
    pending = Promise.resolve().then(async () => {
      try {
        while (savedRevision < revision) {
          clearTimeout(timer);
          timer = null;
          const target = revision;
          onStatus('saving');
          const result = await write(structuredClone(getData()));
          if (result === false) throw new Error('La escritura no se completó');
          savedRevision = target;
          onStatus(savedRevision === revision ? 'saved' : 'saving');
        }
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los cambios:', error);
        onStatus('error');
        return false;
      }
    }).finally(() => { pending = null; });
    return pending;
  }

  return {
    save({ delayed = false } = {}) {
      revision++;
      onStatus('saving');
      if (!delayed) return flush();
      clearTimeout(timer);
      timer = setTimeout(flush, 350);
      return Promise.resolve(true);
    },
    flush,
  };
}
