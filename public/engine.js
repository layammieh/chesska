// Talks to Stockfish in a web worker, one search at a time.
export class Engine {
  constructor(onError) {
    this.queue = Promise.resolve();
    this.listener = null;
    this.worker = new Worker('vendor/stockfish-19-lite-single.js');
    this.worker.onerror = (e) => onError?.(e);
    this.worker.onmessage = (e) => this.listener?.(String(e.data));
    this.ready = this.run('uci', 'uciok');
  }

  run(commands, until, onLine) {
    const job = this.queue.then(() => new Promise((resolve) => {
      this.listener = (line) => {
        onLine?.(line);
        if (line.startsWith(until)) { this.listener = null; resolve(line); }
      };
      for (const c of [].concat(commands)) this.worker.postMessage(c);
    }));
    this.queue = job;
    return job;
  }

  // Ends the current search early; its promise still resolves.
  stop() { this.worker.postMessage('stop'); }

  // Resolves to { cp, mate, best, pv }, scores from White's point of view.
  async analyse(fen, { go = 'go depth 16 movetime 900', skill = 20, onInfo } = {}) {
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    let result = { cp: 0, mate: null, pv: [] };
    const done = await this.run(
      [`setoption name Skill Level value ${skill}`, `position fen ${fen}`, go],
      'bestmove',
      (line) => {
        const m = /^info .*?score (cp|mate) (-?\d+)(.*)/.exec(line);
        if (!m || /\b(upper|lower)bound\b/.test(m[3])) return;
        const pv = / pv (.+)$/.exec(m[3]);
        if (!pv) return;
        const n = Number(m[2]) * sign;
        result = { cp: m[1] === 'cp' ? n : null, mate: m[1] === 'mate' ? n : null, pv: pv[1].trim().split(' ') };
        onInfo?.(result);
      },
    );
    return { ...result, best: done.split(' ')[1] };
  }
}
