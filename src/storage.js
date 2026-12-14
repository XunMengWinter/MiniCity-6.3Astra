const db = new Promise((resolve, reject) => {
  const req = indexedDB.open("MiniCity", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("city");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function slot(name, s) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const tx = database.transaction("city", s ? "readwrite" : "readonly");
    const store = tx.objectStore("city"),
      req = s ? store.put(s, name) : store.get(name);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
let ac, master, filter, bg, timer;
export function sound(on, getState) {
  if (!on) {
    clearInterval(timer);
    ac?.suspend();
    return;
  }
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = 0.18;
    master.connect(ac.destination);
    let buf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    let data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let noise = ac.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    filter = ac.createBiquadFilter();
    bg = ac.createGain();
    noise.connect(filter);
    filter.connect(bg);
    bg.connect(master);
    noise.start();
  }
  ac.resume();
  let i = 0;
  function note(freq, len, vol) {
    let osc = ac.createOscillator(),
      env = ac.createGain(),
      t = ac.currentTime;
    osc.frequency.value = freq;
    osc.connect(env);
    env.connect(master);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.start();
    osc.stop(t + len);
  }
  timer = setInterval(() => {
    let [s, c] = getState(),
      night = s.t % 1440 < 360 || s.t % 1440 > 1140,
      wet = s.weather >= 2;
    let near = Math.abs(c.x - 13) < 7,
      street = c.d < 20;
    filter.frequency.setTargetAtTime(
      wet ? 2500 : near ? 850 : street ? 330 : 180,
      ac.currentTime,
      0.35,
    );
    bg.gain.setTargetAtTime(
      wet ? 0.34 : near ? 0.24 : night ? 0.04 : 0.12,
      ac.currentTime,
      0.4,
    );
    let root =
      [261.63, 220, 174.61, 196][Math.floor(i / 8) % 4] * (night ? 0.75 : 1);
    if (i % 4 === 0) note(root / 2, 3, 0.23);
    if (i % 8 !== 7)
      note(root * [1, 1.5, 2, 2.5, 3, 2, 1.5, 1][i % 8], 2.5, 0.088);
    if (street && s.buses.some((b) => Math.hypot(b.x - c.x, b.z - c.z) < 6))
      note(83, 0.74, 0.16);
    if (!wet && !night && near && i % 9 === 1) note(1540, 0.28, 0.07);
    i++;
  }, 590);
}
