export function createPersistence({ getData, write, onStatus }) {
  let timer;
  let revision = 0;
  let savedRevision = 0;
  let queue = Promise.resolve(true);

  function flush() {
    clearTimeout(timer);
    timer = null;
    const target = revision;
    queue = queue.then(async () => {
      if (target <= savedRevision) return true;
      onStatus('saving');
      try {
        await write(structuredClone(getData()));
        savedRevision = target;
        onStatus(savedRevision === revision ? 'saved' : 'saving');
        return true;
      } catch (error) {
        console.error('No se pudieron guardar los cambios:', error);
        onStatus('error');
        return false;
      }
    });
    return queue;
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
