import { useCallback, useEffect, useRef, useState } from 'react';

// Gọi fn ngay và lặp lại mỗi `ms` mili-giây
export function usePoll(fn, ms, deps = []) {
  const ref = useRef(fn);
  ref.current = fn;
  const [err, setErr] = useState(null);
  const run = useCallback(async () => {
    try { await ref.current(); setErr(null); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => {
    run();
    const i = setInterval(run, ms);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, run, ...deps]);
  return { reload: run, err };
}
