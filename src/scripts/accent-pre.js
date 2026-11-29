/* Akzentfarbe: bei jedem neuen Besuch zufällig und nie dieselbe wie beim letzten Besuch;
   innerhalb eines Besuchs (Tab) bleibt sie gleich. Läuft vor dem ersten Bild. */
(function () {
  var P = [["Koralle","#FF7F71"],["Orange","#FF9044"],["Bernstein","#FFB334"],["Gelb","#F6D732"],["Limette","#B9E855"],["Mint","#60E7B4"],["Celeste","#67E2DA"],["Eisblau","#6DCAF8"],["Kornblume","#7CAAFE"],["Lavendel","#B89FFE"],["Orchidee","#EA86E7"],["Rosa","#FF82B1"]];
  var i = -1, last = null;
  try { var s = sessionStorage.getItem("aloha-accent-now"); if (s !== null && P[+s]) i = +s; } catch (e) {}
  if (i < 0) {
    try { last = localStorage.getItem("aloha-accent"); } catch (e) {}
    do { i = Math.floor(Math.random() * P.length); } while (P[i][0] === last);
    try { localStorage.setItem("aloha-accent", P[i][0]); sessionStorage.setItem("aloha-accent-now", String(i)); } catch (e) {}
  }
  document.documentElement.style.setProperty("--accent", P[i][1]);
  window.alohaAccent = { palette: P, index: i };
})();
